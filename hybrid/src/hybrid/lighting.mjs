import * as THREE from 'three';

// Location modules share a few materials, but they do not share a lighting
// implementation. Keep the preset application here so every one of the
// generated locations receives the same time-of-day treatment.
const temp = new THREE.Vector3();
const TINTS = {
  day: {room: [1, 1, 1], window: [1, 1, 1], practical: '#ffe3ae'},
  evening: {room: [1.08, .86, .70], window: [1.22, .84, .52], practical: '#ffb45f'},
  night: {room: [.34, .43, .72], window: [1.48, .91, .50], practical: '#ffc46d'},
  dramatic: {room: [.55, .59, .78], window: [1.16, .68, .45], practical: '#ff815d'},
};

function tintFor(preset) { return TINTS[preset] ?? TINTS.day; }

function materialTint(object, preset) {
  const material = object.material;
  if (!material?.color) return;
  material.userData ??= {};
  material.userData.hybridBaseColor ??= material.color.clone();
  const tint = tintFor(preset);
  const mappedBackdrop = Boolean(material.map) && object.getWorldPosition(temp).y > 1.45;
  const multiplier = mappedBackdrop && preset !== 'day' ? tint.window : tint.room;
  material.color.copy(material.userData.hybridBaseColor).multiply(new THREE.Color(...multiplier));
  if (material.emissive) {
    material.userData.hybridBaseEmissive ??= material.emissive.clone();
    material.emissive.copy(material.userData.hybridBaseEmissive).multiply(new THREE.Color(...multiplier));
  }
}

function addPracticalLights(room) {
  if (room.userData.hybridPracticalLights) return room.userData.hybridPracticalLights;
  const lights = [-2.8, 2.8].map((x, i) => {
    const light = new THREE.PointLight(i ? '#ffc875' : '#ffb35e', 0, 7, 2);
    light.position.set(x, 3.05, -2.25);
    light.userData.hybridPractical = true;
    room.add(light);
    return light;
  });
  room.userData.hybridPracticalLights = lights;
  return lights;
}

export function applyLocationLighting(room, light, preset) {
  const tint = tintFor(preset);
  const practical = addPracticalLights(room);
  room.traverse(object => {
    if (object.isLight) {
      const source = object;
      source.userData.baseIntensity ??= source.intensity;
      source.userData.baseColor ??= source.color.clone();
      if (source.userData.hybridPractical) {
        source.color.set(tint.practical);
        source.intensity = source.userData.baseIntensity * (preset === 'night' ? .72 : preset === 'evening' ? .48 : preset === 'dramatic' ? .28 : 0);
      } else if (source.isDirectionalLight) {
        source.color.set(light.key);
        source.intensity = source.userData.baseIntensity * (light.keyIntensity / 2.4);
      } else if (source.isHemisphereLight) {
        source.color.set(light.fill);
        source.groundColor.set(preset === 'night' ? '#101a38' : light.fill);
        source.intensity = source.userData.baseIntensity * (light.fillIntensity / .9);
      } else {
        source.intensity = source.userData.baseIntensity * (light.keyIntensity / 2.4);
      }
    } else if (object.isMesh) {
      materialTint(object, preset);
    }
  });
  // A little warm light behind the cast makes windows and practicals read as
  // lit without washing the blue night grade over the characters.
  practical.forEach(lightObject => {
    lightObject.intensity = lightObject.userData.baseIntensity * (preset === 'night' ? .72 : preset === 'evening' ? .48 : preset === 'dramatic' ? .28 : 0);
  });
}

export const STAGE_TINTS = {
  day: '#ffffff', evening: '#fff4e8', night: '#d9e5ff', dramatic: '#eef0ff',
};
