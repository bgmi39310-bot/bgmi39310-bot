// EduViz 3D - Educational 3D Visualizer System
// Safe memory management, touch handling, delta time scaling, proper disposal.

let scene, camera, renderer, controls;
let currentObjects = [];
let raycaster, mouse;
let clock = new THREE.Clock();
let activeTopic = 'solar';

const topicsData = {
    solar: {
        title: "The Solar System",
        desc: "A model showcasing the Sun and the inner planets with relative orbital motion and scaling.",
        stats: "Scale: Not to actual scale | Center: Sun"
    },
    atom: {
        title: "Atomic Structure (Bohr Model)",
        desc: "Consists of a central dense nucleus (protons & neutrons) surrounded by orbiting electrons.",
        stats: "Particles: Nucleus + 3 Electrons"
    },
    volcano: {
        title: "Volcano Eruption Mechanics",
        desc: "Shows magma chamber pressure underneath the crust leading to volcanic vents and eruption.",
        stats: "Layers: Magma Chamber, Conduit, Crater"
    },
    dna: {
        title: "DNA Double Helix",
        desc: "The molecular structure carrying genetic instructions used in growth, development, and functioning.",
        stats: "Structure: Double-stranded coiled polymers"
    }
};

function init() {
    const container = document.getElementById('canvas-container');
    
    // Scene setup
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0f19, 0.015);

    // Camera setup
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 15, 25);

    // Renderer setup
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 100;
    controls.minDistance = 5;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(20, 40, 20);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0xffaa00, 2, 50);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    // Raycaster & Mouse for Interaction
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    // Event Listeners
    window.addEventListener('resize', onWindowResize, false);
    window.addEventListener('pointerdown', onPointerDown, false);

    setupUI();

    // Load initial topic
    loadTopic('solar');

    // Start animation loop
    animate();
}

function clearScene() {
    currentObjects.forEach(obj => {
        scene.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
            if (Array.isArray(obj.material)) {
                obj.material.forEach(mat => mat.dispose());
            } else {
                obj.material.dispose();
            }
        }
        // Dispose children recursively if any group
        obj.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
    });
    currentObjects = [];
}

function loadTopic(topicKey) {
    clearScene();
    activeTopic = topicKey;
    updateInfoPanel(topicKey);

    switch(topicKey) {
        case 'solar':
            createSolarSystem();
            break;
        case 'atom':
            createAtom();
            break;
        case 'volcano':
            createVolcano();
            break;
        case 'dna':
            createDNA();
            break;
        default:
            createSolarSystem();
            break;
    }
}

// --- Topic 1: Solar System ---
function createSolarSystem() {
    // Sun
    const sunGeo = new THREE.SphereGeometry(3, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    scene.add(sun);
    currentObjects.push(sun);

    // Planets data: [name, radius, distance, speed, color]
    const planetsData = [
        { name: 'Mercury', r: 0.4, dist: 6, speed: 1.5, color: 0x888888 },
        { name: 'Venus', r: 0.8, dist: 9, speed: 1.2, color: 0xe3bb76 },
        { name: 'Earth', r: 0.9, dist: 13, speed: 1.0, color: 0x2277ff },
        { name: 'Mars', r: 0.6, dist: 17, speed: 0.8, color: 0xcc4400 }
    ];

    planetsData.forEach(data => {
        const orbitGroup = new THREE.Group();
        scene.add(orbitGroup);
        currentObjects.push(orbitGroup);

        const planetGeo = new THREE.SphereGeometry(data.r, 24, 24);
        const planetMat = new THREE.MeshStandardMaterial({ color: data.color, roughness: 0.7 });
        const planet = new THREE.Mesh(planetGeo, planetMat);
        planet.position.x = data.dist;
        planet.castShadow = true;
        planet.receiveShadow = true;
        planet.userData = { name: data.name, type: 'Planet' };
        orbitGroup.add(planet);

        orbitGroup.userData = { speed: data.speed, type: 'orbit' };
    });
}

// --- Topic 2: Atom Structure ---
function createAtom() {
    // Nucleus
    const nucleusGroup = new THREE.Group();
    scene.add(nucleusGroup);
    currentObjects.push(nucleusGroup);

    const protonMat = new THREE.MeshStandardMaterial({ color: 0xff3333, roughness: 0.3 });
    const neutronMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.3 });
    const sphereGeo = new THREE.SphereGeometry(0.6, 16, 16);

    for (let i = 0; i < 3; i++) {
        const p = new THREE.Mesh(sphereGeo, protonMat);
        p.position.set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8);
        nucleusGroup.add(p);
        
        const n = new THREE.Mesh(sphereGeo, neutronMat);
        n.position.set((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8);
        nucleusGroup.add(n);
    }
    nucleusGroup.userData = { name: "Atomic Nucleus", type: "Nucleus" };

    // Electrons & Orbits
    const electronMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00ffff, emissiveIntensity: 0.5 });
    const electronGeo = new THREE.SphereGeometry(0.25, 16, 16);

    for (let i = 0; i < 3; i++) {
        const orbitGroup = new THREE.Group();
        orbitGroup.rotation.z = (Math.PI / 3) * i;
        orbitGroup.rotation.y = (Math.PI / 4) * i;
        scene.add(orbitGroup);
        currentObjects.push(orbitGroup);

        const electron = new THREE.Mesh(electronGeo, electronMat);
        electron.position.x = 6;
        electron.userData = { name: `Electron ${i+1}`, type: "Electron" };
        orbitGroup.add(electron);

        orbitGroup.userData = { speed: 2.5 + i * 0.5, type: 'orbit' };
    }
}

// --- Topic 3: Volcano Eruption ---
function createVolcano() {
    const volcanoGroup = new THREE.Group();
    scene.add(volcanoGroup);
    currentObjects.push(volcanoGroup);

    // Mountain Cone
    const coneGeo = new THREE.ConeGeometry(8, 10, 32);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.9 });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 0;
    cone.userData = { name: "Volcanic Cone & Crust", type: "Geology" };
    volcanoGroup.add(cone);

    // Magma Chamber / Lava Core
    const magmaGeo = new THREE.SphereGeometry(2.5, 16, 16);
    const magmaMat = new THREE.MeshBasicMaterial({ color: 0xff3300 });
    const magma = new THREE.Mesh(magmaGeo, magmaMat);
    magma.position.y = -3;
    volcanoGroup.add(magma);

    // Erupting particles / lava flow
    const particleGroup = new THREE.Group();
    volcanoGroup.add(particleGroup);
    
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const lavaGeo = new THREE.SphereGeometry(0.3, 8, 8);
    
    for (let i = 0; i < 15; i++) {
        const particle = new THREE.Mesh(lavaGeo, lavaMat);
        particle.position.set(
            (Math.random() - 0.5) * 1,
            5 + Math.random() * 2,
            (Math.random() - 0.5) * 1
        );
        particle.userData = { 
            velocity: new THREE.Vector3((Math.random() - 0.5) * 2, 2 + Math.random() * 3, (Math.random() - 0.5) * 2),
            type: 'lavaParticle'
        };
        particleGroup.add(particle);
    }
    particleGroup.userData = { type: 'lavaSystem' };
}

// --- Topic 4: DNA Helix ---
function createDNA() {
    const dnaGroup = new THREE.Group();
    scene.add(dnaGroup);
    currentObjects.push(dnaGroup);

    const sphereGeo = new THREE.SphereGeometry(0.3, 16, 16);
    const matA = new THREE.MeshStandardMaterial({ color: 0xff5555 });
    const matT = new THREE.MeshStandardMaterial({ color: 0x5555ff });
    const cylGeo = new THREE.CylinderGeometry(0.08, 0.08, 2, 8);
    const linkMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });

    const steps = 15;
    for (let i = 0; i < steps; i++) {
        const angle = i * 0.4;
        const y = (i - steps / 2) * 0.6;

        const x1 = Math.cos(angle) * 3;
        const z1 = Math.sin(angle) * 3;
        const x2 = Math.cos(angle + Math.PI) * 3;
        const z2 = Math.sin(angle + Math.PI) * 3;

        const s1 = new THREE.Mesh(sphereGeo, matA);
        s1.position.set(x1, y, z1);
        s1.userData = { name: "Nucleotide Base A-T", type: "DNA Strand" };
        dnaGroup.add(s1);

        const s2 = new THREE.Mesh(sphereGeo, matT);
        s2.position.set(x2, y, z2);
        s2.userData = { name: "Nucleotide Base T-A", type: "DNA Strand" };
        dnaGroup.add(s2);
    }
    dnaGroup.userData = { type: 'dnaHelix' };
}

// --- UI & Query Handling ---
function setupUI() {
    const askBtn = document.getElementById('ask-btn');
    const queryInput = document.getElementById('user-query');
    const chips = document.querySelectorAll('.chip');

    askBtn.addEventListener('click', () => {
        handleQuery(queryInput.value);
    });

    queryInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleQuery(queryInput.value);
        }
    });

    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const topic = chip.getAttribute('data-topic');
            queryInput.value = chip.textContent;
            loadTopic(topic);
        });
    });
}

function handleQuery(text) {
    if (!text || text.trim() === '') return;
    const cleanText = text.toLowerCase();

    if (cleanText.includes('solar') || cleanText.includes('planet') || cleanText.includes('space')) {
        loadTopic('solar');
    } else if (cleanText.includes('atom') || cleanText.includes('electron') || cleanText.includes('chemistry')) {
        loadTopic('atom');
    } else if (cleanText.includes('volcano') || cleanText.includes('lava') || cleanText.includes('mountain') || cleanText.includes('earth')) {
        loadTopic('volcano');
    } else if (cleanText.includes('dna') || cleanText.includes('gene') || cleanText.includes('biology')) {
        loadTopic('dna');
    } else {
        // Fallback default dynamic concept
        loadTopic('solar');
        document.getElementById('info-title').textContent = `Result for: "${text}"`;
        document.getElementById('info-desc').textContent = "Showing closest matching interactive 3D model visualization.";
    }
}

function updateInfoPanel(topicKey) {
    const panel = document.getElementById('info-panel');
    const data = topicsData[topicKey];
    if (!data) return;

    document.getElementById('info-title').textContent = data.title;
    document.getElementById('info-desc').textContent = data.desc;
    document.getElementById('info-stats').textContent = data.stats;
    panel.classList.remove('hidden');
}

// --- Interaction / Raycasting ---
function onPointerDown(event) {
    // Ignore UI clicks
    if (event.clientY < 80 || event.clientX < 20 || event.clientX > window.innerWidth - 20) return;

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    if (intersects.length > 0) {
        let obj = intersects[0].object;
        // Traverse up to find named object
        while (obj && !obj.userData?.name && obj.parent && obj !== scene) {
            obj = obj.parent;
        }

        if (obj && obj.userData && obj.userData.name) {
            document.getElementById('info-title').textContent = obj.userData.name;
            document.getElementById('info-desc').textContent = `Selected component type: ${obj.userData.type || 'Interactive Element'}.`;
            document.getElementById('info-panel').classList.remove('hidden');
        }
    }
}

// --- Animation Loop ---
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    // Animate scene objects based on topic
    currentObjects.forEach(obj => {
        if (obj.userData && obj.userData.type === 'orbit') {
            obj.rotation.y += (obj.userData.speed || 1) * delta;
        }
        if (activeTopic === 'dna' && obj.userData && obj.userData.type === 'dnaHelix') {
            obj.rotation.y += 0.5 * delta;
        }
        if (activeTopic === 'volcano') {
            obj.traverse(child => {
                if (child.userData && child.userData.type === 'lavaParticle') {
                    child.position.addScaledVector(child.userData.velocity, delta);
                    if (child.position.y > 8) {
                        child.position.y = 5;
                        child.position.x = (Math.random() - 0.5) * 1;
                        child.position.z = (Math.random() - 0.5) * 1;
                    }
                }
            });
        }
    });

    controls.update();
    renderer.render(scene, camera);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Initialize on load
window.onload = init;