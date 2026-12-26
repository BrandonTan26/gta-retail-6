import * as THREE from 'three';

export function setupNetwork({ scene, player, onToast }) {
  const remotePlayers = {};
  let localStream = null;
  let micEnabled = false;
  const peer = new Peer();

  const peerIdEl = document.getElementById('my-peer-id');
  const modal = document.getElementById('mp-modal');
  const micBtn = document.getElementById('btn-mic');

  peer.on('open', (id) => {
    peerIdEl.textContent = id;
  });

  peer.on('connection', (conn) => bindData(conn));

  peer.on('call', async (call) => {
    try {
      if (!localStream) {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      call.answer(localStream);
      call.on('stream', (stream) => {
        const audio = new Audio();
        audio.srcObject = stream;
        audio.play();
      });
    } catch {
      onToast('Izin mikrofon ditolak.');
    }
  });

  function bindData(conn) {
    conn.on('data', (data) => {
      if (!remotePlayers[conn.peer]) {
        const rp = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.34, 1.0, 6, 12),
          new THREE.MeshStandardMaterial({ color: 0xa855f7 })
        );
        scene.add(rp);
        remotePlayers[conn.peer] = rp;
        onToast('Teman bergabung ke Serang City!');
      }
      remotePlayers[conn.peer].position.set(data.x, data.y + 0.9, data.z);
    });

    setInterval(() => {
      if (conn.open) {
        conn.send({
          x: player.position.x,
          y: player.position.y,
          z: player.position.z,
        });
      }
    }, 100);
  }

  document.getElementById('btn-open-mp').onclick = () => (modal.style.display = 'flex');
  document.getElementById('btn-close-mp').onclick = () => (modal.style.display = 'none');

  document.getElementById('btn-connect-peer').onclick = async () => {
    const targetId = document.getElementById('target-peer-id').value.trim();
    if (!targetId) return;
    bindData(peer.connect(targetId));
    try {
      if (!localStream) {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const call = peer.call(targetId, localStream);
      call.on('stream', (stream) => {
        const audio = new Audio();
        audio.srcObject = stream;
        audio.play();
      });
    } catch {
      onToast('Terhubung tanpa mikrofon.');
    }
    modal.style.display = 'none';
    onToast('Mencoba terhubung ke teman...');
  };

  micBtn.onclick = async () => {
    try {
      if (!localStream) {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      micEnabled = !micEnabled;
      localStream.getAudioTracks().forEach((t) => (t.enabled = micEnabled));
      micBtn.textContent = micEnabled ? '🎙️ ON' : '🎙️ OFF';
      micBtn.className = 'btn-mini ' + (micEnabled ? 'mic-on' : 'mic-off');
      onToast(micEnabled ? 'Mikrofon Aktif' : 'Mikrofon Dimatikan');
    } catch {
      onToast('Aktifkan izin mikrofon di browser.');
    }
  };
}
