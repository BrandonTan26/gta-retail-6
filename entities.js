const loader = new GLTFLoader();
  loader.load(
    './models/avatar.glb',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });

      // Auto-scale biar tinggi ~1.8m
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 0) {
        const s = 1.8 / size.y;
        model.scale.setScalar(s);
      }

      // Pastikan kaki tepat menapak di y = 0
      model.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(model);
      model.position.y -= scaledBox.min.y;

      // Cari tulang & turunkan tangan dari T-Pose ke posisi normal
      state.bones = {};
      model.traverse((obj) => {
        if (obj.isBone) {
          const n = obj.name.toLowerCase();
          if (n.endsWith('leftarm')) state.bones.leftArm = obj;
          if (n.endsWith('rightarm')) state.bones.rightArm = obj;
          if (n.endsWith('leftforearm')) state.bones.leftForeArm = obj;
          if (n.endsWith('rightforearm')) state.bones.rightForeArm = obj;
          if (n.endsWith('leftupleg')) state.bones.leftUpLeg = obj;
          if (n.endsWith('rightupleg')) state.bones.rightUpLeg = obj;
          if (n.endsWith('leftleg')) state.bones.leftLeg = obj;
          if (n.endsWith('rightleg')) state.bones.rightLeg = obj;
        }
      });

      // Posisi tangan santai ke bawah (bukan T-pose lagi)
      if (state.bones.leftArm) state.bones.leftArm.rotation.z = 1.25;
      if (state.bones.rightArm) state.bones.rightArm.rotation.z = -1.25;
      if (state.bones.leftForeArm) state.bones.leftForeArm.rotation.z = 0.15;
      if (state.bones.rightForeArm) state.bones.rightForeArm.rotation.z = -0.15;

      player.add(model);
      state.usingGLB = true;

      if (gltf.animations && gltf.animations.length > 0) {
        state.mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => {
          state.actions[clip.name.toLowerCase()] = state.mixer.clipAction(clip);
        });
      }
      onStatus?.('Model 3D avatar.glb berhasil dimuat!');
    },
    undefined,
    (err) => {
      console.error('Gagal load avatar.glb:', err);
      buildFallback();
      onStatus?.('Gagal memuat avatar.glb, memakai karakter cadangan.');
    }
  );
