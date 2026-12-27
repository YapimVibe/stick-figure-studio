import * as THREE from 'three';

export default {
  id: 'location.hybrid-courtyard',
  build(THREE) {
    const group = new THREE.Group();
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(12, .18, 14),
      new THREE.MeshStandardMaterial({color: '#b88a5c', roughness: .85}),
    );
    floor.position.y = -.09;
    floor.receiveShadow = true;
    group.add(floor);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(12, 5.2, .16),
      new THREE.MeshStandardMaterial({color: '#d8c09a', roughness: .9}),
    );
    wall.position.set(0, 2.6, -4.5);
    wall.receiveShadow = true;
    group.add(wall);
    const sun = new THREE.DirectionalLight('#ffe3b0', 2.4);
    sun.position.set(-3, 6, 4);
    sun.castShadow = true;
    group.add(sun, sun.target);
    group.add(new THREE.HemisphereLight('#d6e8ff', '#7c5f4d', .85));
    return {group, lights: [sun], floorY: 0, stage: {width: 12, depth: 14}};
  },
};
