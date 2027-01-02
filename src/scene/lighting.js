import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { LightProbeGenerator } from 'three/addons/lights/LightProbeGenerator.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

function sunVecFromAngles(elevDeg, azimDeg, target) {
  const phi = THREE.MathUtils.degToRad(90 - elevDeg);
  const theta = THREE.MathUtils.degToRad(azimDeg);
  return target.setFromSphericalCoords(1, phi, theta).normalize();
}

export function createLightingRig(scene, renderer, materials, initialPreset) {
  // Real Preetham atmospheric scattering sky with volumetric clouds (Three.js r188)
  const sky = new Sky();
  sky.scale.setScalar(4500);
  const skyUniforms = sky.material.uniforms;
  scene.add(sky);

  // Dedicated environment-bake scene (Sky with sun disc off + warm ground hemisphere)
  // so glass, water, chrome & car paint reflect actual outdoor sky & horizon — not grey studio panels!
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(200);
  envSky.material.uniforms.showSunDisc.value = 0;
  envScene.add(envSky);

  const groundBounce = new THREE.Mesh(
    new THREE.CircleGeometry(195, 8),
    new THREE.MeshBasicMaterial({ color: 0x625848 })
  );
  groundBounce.rotation.x = -Math.PI * 0.5;
  groundBounce.position.y = -1;
  envScene.add(groundBounce);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rgbeLoader = new RGBELoader();
  const hdriCache = new Map();
  let activePresetId = initialPreset.id;
  const probeCubeRT = new THREE.WebGLCubeRenderTarget(64, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const probeCubeCam = new THREE.CubeCamera(0.1, 250, probeCubeRT);
  envScene.add(probeCubeCam);
  const lightProbe = new THREE.LightProbe();
  lightProbe.intensity = 0.35;
  scene.add(lightProbe);
  let currentEnvRT = null;

  function applySkyUniforms(targetUniforms, preset, sunDirVec, showDisc) {
    targetUniforms.turbidity.value = preset.skyTurbidity;
    targetUniforms.rayleigh.value = preset.skyRayleigh;
    targetUniforms.mieCoefficient.value = preset.skyMieCoeff;
    targetUniforms.mieDirectionalG.value = preset.skyMieG;
    targetUniforms.cloudCoverage.value = 0;
    targetUniforms.cloudDensity.value = 0;
    targetUniforms.cloudElevation.value = preset.cloudElevation;
    targetUniforms.sunPosition.value.copy(sunDirVec);
    targetUniforms.showSunDisc.value = showDisc;
  }

  function loadHdriForPreset(preset) {
    const url = `/hdri/${preset.id}.hdr`;
    if (hdriCache.has(url)) {
      const cached = hdriCache.get(url);
      if (cached && activePresetId === preset.id) {
        scene.environment = cached.texture;
        scene.environmentIntensity = preset.envIntensity;
      }
      return;
    }
    hdriCache.set(url, null);
    rgbeLoader.load(
      url,
      (hdrTex) => {
        const envRT = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        hdriCache.set(url, envRT);
        if (activePresetId === preset.id) {
          scene.environment = envRT.texture;
          scene.environmentIntensity = preset.envIntensity;
        }
      },
      undefined,
      () => {
        // Optional HDRI not present — keep procedural Sky PMREM active silently.
      }
    );
  }

  function bakeEnvironment(preset, sunDirVec) {
    activePresetId = preset.id;
    // Disable volumetric cloud raymarching inside the blurred reflection cubemap (10x faster startup bake;
    // the visible sky dome in the main scene still keeps full volumetric clouds!)
    applySkyUniforms(envSky.material.uniforms, preset, sunDirVec, 0);
    envSky.material.uniforms.cloudCoverage.value = 0;
    envSky.material.uniforms.cloudDensity.value = 0;
    // Tint lower hemisphere bounce subtly per time of day
    if (preset.id === 'evening') groundBounce.material.color.setHex(0x181c26);
    else if (preset.id === 'golden') groundBounce.material.color.setHex(0x6e5942);
    else groundBounce.material.color.setHex(0x6c7560);

    const prevRT = currentEnvRT;
    currentEnvRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = currentEnvRT.texture;
    scene.environmentIntensity = preset.envIntensity;

    // Bake spherical-harmonic LightProbe from the same sky/ground scene (zero per-frame cost!)
    probeCubeCam.update(renderer, envScene);
    try {
      const bakedProbe = LightProbeGenerator.fromCubeRenderTarget(renderer, probeCubeRT);
      if (bakedProbe?.sh) {
        lightProbe.sh.copy(bakedProbe.sh);
        lightProbe.intensity = preset.id === 'evening' ? 0.22 : preset.id === 'golden' ? 0.38 : 0.42;
      }
    } catch {}

    if (prevRT) prevRT.dispose();

    // If a real Poly Haven HDRI exists at public/hdri/<preset.id>.hdr, swap it in seamlessly.
    loadHdriForPreset(preset);
  }

  // Linear aerial perspective fog matched to horizon mood
  const fog = new THREE.Fog(initialPreset.fogColor, initialPreset.fogNear, initialPreset.fogFar);
  scene.fog = fog;
  scene.background = new THREE.Color(initialPreset.background);

  // Subtle hemisphere bounce (kept restrained per r188 IBL rule)
  const hemiLight = new THREE.HemisphereLight(
    initialPreset.hemiSky,
    initialPreset.hemiGround,
    initialPreset.hemiIntensity
  );
  scene.add(hemiLight);

  // Primary shadow-casting DirectionalLight with crisp static 2K shadow map (autoUpdate=false -> zero per-frame cost!)
  const isTouch =
    typeof window !== 'undefined' &&
    (navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)')?.matches);
  const shadowRes = isTouch ? 1536 : 2048;
  const sunLight = new THREE.DirectionalLight(initialPreset.sunColor, initialPreset.sunIntensity);
  sunLight.position.set(...initialPreset.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(shadowRes, shadowRes);
  sunLight.shadow.radius = 1.65;
  sunLight.shadow.bias = -0.00016;
  sunLight.shadow.normalBias = 0.016;
  const sc = sunLight.shadow.camera;
  sc.near = 2;
  sc.far = 92;
  sc.left = -18;
  sc.right = 18;
  sc.top = 16;
  sc.bottom = -16;
  scene.add(sunLight);
  scene.add(sunLight.target);
  sunLight.target.position.set(0, 1.8, 0);

  // Non-shadow warm practical architectural lights (zero point-light shadow cost)
  const interiorLightL = new THREE.PointLight(0xffc87a, initialPreset.exteriorLightIntensity * 1.25, 14, 1.85);
  interiorLightL.position.set(-1.0, 2.7, -3.5);
  const interiorLightU = new THREE.PointLight(0xffc980, initialPreset.exteriorLightIntensity * 1.0, 12, 1.85);
  interiorLightU.position.set(0.4, 6.2, -3.8);
  const soffitLight = new THREE.PointLight(0xffb662, initialPreset.exteriorLightIntensity * 0.82, 12, 1.9);
  soffitLight.position.set(-2.5, 3.3, 0.4);
  const entryLight = new THREE.PointLight(0xffbc70, initialPreset.exteriorLightIntensity * 0.78, 8.5, 2.0);
  entryLight.position.set(-4.6, 2.4, -0.1);
  const poolGlowLight = new THREE.PointLight(0x25d2e8, initialPreset.poolLightIntensity * 1.15, 14, 1.65);
  poolGlowLight.position.set(5.5, 0.45, 5.2);
  scene.add(interiorLightL, interiorLightU, soffitLight, entryLight, poolGlowLight);

  // Transition targets
  let target = initialPreset;
  const targetSunPos = new THREE.Vector3(...initialPreset.sunPos);
  const currentSunDir = new THREE.Vector3();
  const targetSunDir = new THREE.Vector3();
  sunVecFromAngles(initialPreset.skyElevation, initialPreset.skyAzimuth, currentSunDir);
  targetSunDir.copy(currentSunDir);

  const cBg = new THREE.Color(initialPreset.background);
  const cFog = new THREE.Color(initialPreset.fogColor);
  const cSun = new THREE.Color(initialPreset.sunColor);
  const cHemiSky = new THREE.Color(initialPreset.hemiSky);
  const cHemiGround = new THREE.Color(initialPreset.hemiGround);
  const cWater = new THREE.Color(initialPreset.waterColor);

  renderer.toneMappingExposure = initialPreset.exposure;
  applySkyUniforms(skyUniforms, initialPreset, currentSunDir, initialPreset.showSunDisc);
  // Seed scene.environment asynchronously on first post-paint frame via ensureEnvBaked()

  function applyPreset(preset, instant = false) {
    target = preset;
    targetSunPos.set(...preset.sunPos);
    sunVecFromAngles(preset.skyElevation, preset.skyAzimuth, targetSunDir);
    cBg.setHex(preset.background);
    cFog.setHex(preset.fogColor);
    cSun.setHex(preset.sunColor);
    cHemiSky.setHex(preset.hemiSky);
    cHemiGround.setHex(preset.hemiGround);
    cWater.setHex(preset.waterColor);

    // Update sky shader uniforms & bake matching PMREM reflections immediately
    applySkyUniforms(skyUniforms, preset, targetSunDir, preset.showSunDisc);
    bakeEnvironment(preset, targetSunDir);

    if (instant) {
      update(10);
    }
  }

  let lightmapActive = false;

  function update(dt) {
    const t = Math.min(1, 1 - Math.exp(-4.2 * dt));
    scene.background.lerp(cBg, t);
    fog.color.lerp(cFog, t);
    fog.near = THREE.MathUtils.lerp(fog.near, target.fogNear, t);
    fog.far = THREE.MathUtils.lerp(fog.far, target.fogFar, t);

    currentSunDir.lerp(targetSunDir, t).normalize();
    skyUniforms.sunPosition.value.copy(currentSunDir);

    sunLight.position.lerp(targetSunPos, t);
    sunLight.color.lerp(cSun, t);
    sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, target.sunIntensity, t);

    // When Cycles ray-traced indirect GI lightmaps are active, dial back diffuse sky fill
    // so baked bounce light isn't double-lit (specular IBL remains crisp).
    const hemiScale = lightmapActive && target.id !== 'evening' ? 0.25 : 1.0;
    hemiLight.color.lerp(cHemiSky, t);
    hemiLight.groundColor.lerp(cHemiGround, t);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, target.hemiIntensity * hemiScale, t);

    const probeTarget = lightmapActive && target.id !== 'evening' ? 0.08 : (target.id === 'evening' ? 0.22 : target.id === 'golden' ? 0.38 : 0.42);
    lightProbe.intensity = THREE.MathUtils.lerp(lightProbe.intensity, probeTarget, t);

    scene.environmentIntensity = THREE.MathUtils.lerp(scene.environmentIntensity, target.envIntensity, t);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(renderer.toneMappingExposure, target.exposure, t);

    // Interior backdrops + curtains + practical lights (Normiepedia §8: window-first light, minimal fake fill!)
    materials.interiorLiving.emissiveIntensity = THREE.MathUtils.lerp(
      materials.interiorLiving.emissiveIntensity,
      target.interiorEmissive * 0.65,
      t
    );
    materials.interiorBedroom.emissiveIntensity = THREE.MathUtils.lerp(
      materials.interiorBedroom.emissiveIntensity,
      target.interiorEmissive * 0.6,
      t
    );
    // Keep plaster walls strictly zero self-glow in daylight (Normiepedia §8: sun + sky only!)
    materials.interiorWall.emissiveIntensity = THREE.MathUtils.lerp(
      materials.interiorWall.emissiveIntensity,
      target.interiorEmissive > 0.15 ? target.interiorEmissive * 0.035 : 0.0,
      t
    );
    materials.sheerCurtain.emissiveIntensity = THREE.MathUtils.lerp(
      materials.sheerCurtain.emissiveIntensity,
      target.interiorEmissive > 0.15 ? target.interiorEmissive * 0.12 : 0.0,
      t
    );
    materials.interiorCeilingGlow.emissiveIntensity = THREE.MathUtils.lerp(
      materials.interiorCeilingGlow.emissiveIntensity,
      target.interiorEmissive > 0.2 ? target.interiorEmissive * 1.45 : 0.0,
      t
    );
    materials.soffitGlow.emissiveIntensity = THREE.MathUtils.lerp(
      materials.soffitGlow.emissiveIntensity,
      target.exteriorLightIntensity > 0.3 ? 1.85 : 0.0,
      t
    );
    materials.bollardGlow.emissiveIntensity = THREE.MathUtils.lerp(
      materials.bollardGlow.emissiveIntensity,
      target.bollardEmissive,
      t
    );
    materials.poolLed.emissiveIntensity = THREE.MathUtils.lerp(
      materials.poolLed.emissiveIntensity,
      target.poolLightIntensity > 0.5 ? 1.9 : 0.0,
      t
    );

    interiorLightL.intensity = THREE.MathUtils.lerp(interiorLightL.intensity, target.exteriorLightIntensity * 1.15, t);
    interiorLightU.intensity = THREE.MathUtils.lerp(interiorLightU.intensity, target.exteriorLightIntensity * 0.95, t);
    soffitLight.intensity = THREE.MathUtils.lerp(soffitLight.intensity, target.exteriorLightIntensity * 0.72, t);
    entryLight.intensity = THREE.MathUtils.lerp(entryLight.intensity, target.exteriorLightIntensity * 0.65, t);
    poolGlowLight.intensity = THREE.MathUtils.lerp(poolGlowLight.intensity, target.poolLightIntensity * 1.45, t);
  }

    // Defer initial cubemap bake slightly so React paints the loader frame first
    let envBakePending = true;
    const origApplyPreset = applyPreset;
    return {
    applyPreset(preset, instant = false) {
      envBakePending = false;
      origApplyPreset(preset, instant);
    },
    ensureEnvBaked() {
      if (!envBakePending) return;
      envBakePending = false;
      bakeEnvironment(target, currentSunDir);
    },
    setLightmapActive(active) {
      lightmapActive = Boolean(active);
    },
    update,
    getSunDirection: () => currentSunDir,
    getSunColor: () => sunLight.color,
    getWaterColor: () => cWater,
    dispose() {
      sky.dispose();
      envSky.dispose();
      groundBounce.geometry.dispose();
      groundBounce.material.dispose();
      if (currentEnvRT) currentEnvRT.dispose();
      hdriCache.forEach((rt) => rt?.dispose());
      hdriCache.clear();
      probeCubeRT.dispose();
      scene.remove(lightProbe);
      pmrem.dispose();
    },
  };
}
