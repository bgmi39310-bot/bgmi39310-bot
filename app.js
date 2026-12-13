// --- BHARAT 3D/2D INTERACTIVE VISUALIZER ---
let scene, camera, renderer, controls;
let globeMesh, indiaMarker, capitalMarker, neighborMarkers = [];
let clock = new THREE.Clock();
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();

// Data Dictionary for Bharat Queries
const BHARAT_DATA = {
    overview: {
        title: "🇮🇳 Bharat (India) - Overview",
        html: `Bharat duniya ka 7th sabse bada desh (areawise) aur 1st sabse zyada abaadi wala desh hai. Yeh apni vividh sanskriti, itihaas, aur vishal bhugol ke liye prasiddh hai.`
    },
    capital: {
        title: "🏛️ New Delhi - Capital of India",
        html: `New Delhi Bharat ki rajdhani hai, jo political aur cultural hub hai. Yeh Yamuna nadi ke kinare sthit hai aur yahan Rashtrapati Bhavan, Parliament jaise mahatvapurna sthal hain.`
    },
    neighbors: {
        title: "🌐 Padosi Desh (Neighboring Countries)",
        html: `Bharat ke pramukh padosi desh hain:
        <ul>
            <li><b>Uttar (North):</b> China, Nepal, Bhutan</li>
            <li><b>Purab (East):</b> Bangladesh, Myanmar</li>
            <li><b>Pashchim (West):</b> Pakistan</li>
            <li><b>Dakshin (South):</b> Sri Lanka (Samudra ke paar)</li>
        </ul>`
    },
    geography: {
        title: "⛰️ Geography & Features",
        html: `Bharat ki bhugolik sthiti anokhi hai:
        <ul>
            <li><b>Uttar mein:</b> Himalaya parvat mala</li>
            <li><b>Dakshin mein:</b> Arabian Sea, Indian Ocean, aur Bay of Bengal</li>
            <li><b>Pradhan Nadiyaan:</b> Ganga, Yamuna, Brahmaputra, Godavari, Krishna</li>
        </ul>`
    }
};

// Initialization
function init() {
    const container = document.getElementById('canvas-container');
    if (!container) return;

    // Scene setup
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0f19, 0.015);

    // Camera setup
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 18);

    // Renderer setup
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Orbit Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 8;
    controls.maxDistance = 30;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xff9933, 2, 50);
    pointLight.position.set(10, 10, 10);
    scene.add(pointLight);

    // Build Globe & India Model
    createGlobeAndIndia();

    // Event Listeners
    window.addEventListener('resize', onWindowResize);
    setupUI();

    // Start Animation Loop
    animate();
}

// Create 3D Globe with India Highlight
function createGlobeAndIndia() {
    // Globe Base Sphere
    const globeGeo = new THREE.SphereGeometry(5, 64, 64);
    const globeMat = new THREE.MeshStandardMaterial({
        color: 0x1a202c,
        roughness: 0.8,
        metalness: 0.2,
        wireframe: false
    });
    globeMesh = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globeMesh);

    // Atmosphere Glow
    const atmosGeo = new THREE.SphereGeometry(5.2, 64, 64);
    const atmosMat = new THREE.MeshBasicMaterial({
        color: 0xff9933,
        transparent: true,
        opacity: 0.08,
        side: THREE.BackSide
    });
    const atmosphere = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosphere);

    // Convert lat/long to 3D vector on sphere
    function latLongToVector3(lat, lon, radius, altitude = 0) {
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);
        const r = radius + altitude;
        const x = -(r * Math.sin(phi) * Math.cos(theta));
        const z = (r * Math.sin(phi) * Math.sin(theta));
        const y = (r * Math.cos(phi));
        return new THREE.Vector3(x, y, z);
    }

    // India Coordinates approx: Lat 20.5937, Lon 78.9629
    const indiaPos = latLongToVector3(20.5937, 78.9629, 5, 0.05);

    // Highlight India Marker (Orange Glowing Ring/Dot)
    const markerGeo = new THREE.RingGeometry(0.3, 0.5, 32);
    const markerMat = new THREE.MeshBasicMaterial({
        color: 0xff9933,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8
    });
    indiaMarker = new THREE.Mesh(markerGeo, markerMat);
    indiaMarker.position.copy(indiaPos);
    indiaMarker.lookAt(0, 0, 0);
    scene.add(indiaMarker);

    // Capital Marker (New Delhi: Lat 28.6139, Lon 77.2090)
    const delhiPos = latLongToVector3(28.6139, 77.2090, 5, 0.08);
    const delhiGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const delhiMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc });
    capitalMarker = new THREE.Mesh(delhiGeo, delhiMat);
    capitalMarker.position.copy(delhiPos);
    scene.add(capitalMarker);
}

// UI Setup & Query Handler
function setupUI() {
    const input = document.getElementById('query-input');
    const btn = document.getElementById('search-btn');
    const closeBtn = document.getElementById('close-card');
    const chips = document.querySelectorAll('.chip');

    if (!input || !btn) return;

    function processQuery(text) {
        if (!text || typeof text !== 'string') return;
        const cleanText = text.trim().toLowerCase();

        if (cleanText.includes('bharat') || cleanText.includes('india') || cleanText.includes('bare me')) {
            showSummaryCard(BHARAT_DATA.overview);
            focusOnIndia();
        } else if (cleanText.includes('capital') || cleanText.includes('delhi') || cleanText.includes('rajdhani')) {
            showSummaryCard(BHARAT_DATA.capital);
            focusOnDelhi();
        } else if (cleanText.includes('neighbor') || cleanText.includes('padosi') || cleanText.includes('desh')) {
            showSummaryCard(BHARAT_DATA.neighbors);
            focusOnIndia();
        } else if (cleanText.includes('geography') || cleanText.includes('nadi') || cleanText.includes('himalaya')) {
            showSummaryCard(BHARAT_DATA.geography);
            focusOnIndia();
        } else {
            // Default fallback
            showSummaryCard({
                title: "🔍 Jankari Mili",
                html: `Aapne pucha: "<b>${text}</b>". Bharat se judi adhik jankari ke liye upar diye gaye quick buttons dabayein ya 'Bharat ke bare me' likhein.`
            });
        }
        input.value = '';
    }

    btn.addEventListener('click', () => {
        processQuery(input.value);
    });

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            processQuery(input.value);
        }
    });

    closeBtn.addEventListener('click', () => {
        hideSummaryCard();
    });

    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const query = chip.getAttribute('data-query');
            processQuery(query);
        });
    });
}

function showSummaryCard(data) {
    const card = document.getElementById('summary-card');
    const title = document.getElementById('card-title');
    const content = document.getElementById('card-content');
    
    if (!card || !title || !content) return;

    title.innerText = data.title;
    content.innerHTML = data.html;
    card.classList.remove('hidden');
}

function hideSummaryCard() {
    const card = document.getElementById('summary-card');
    if (card) card.classList.add('hidden');
}

// Camera Focus Animations
function focusOnIndia() {
    // Smooth rotate globe so India faces camera
    // India approx angle: rotation around Y
    gsapAnimateGlobe(0, -1.37);
}

function focusOnDelhi() {
    gsapAnimateGlobe(-0.5, -1.35);
}

// Simple custom tween helper for smooth camera/globe transition without extra heavy libs if not loaded
function gsapAnimateGlobe(targetX, targetY) {
    const startTime = performance.now();
    const startX = globeMesh.rotation.x;
    const startY = globeMesh.rotation.y;
    const duration = 1000; //ms

    function updateTween(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const ease = 1 - Math.pow(1 - progress, 3);

        globeMesh.rotation.x = startX + (targetX - startX) * ease;
        globeMesh.rotation.y = startY + (targetY - startY) * ease;

        if (indiaMarker) indiaMarker.rotation.copy(globeMesh.rotation);
        if (capitalMarker) capitalMarker.rotation.copy(globeMesh.rotation);

        if (progress < 1) {
            requestAnimationFrame(updateTween);
        }
    }
    requestAnimationFrame(updateTween);
}

// Window Resize Handler
function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// Main Animation Loop
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    // Gentle idle rotation if user is not interacting
    if (globeMesh && !controls.state == -1) {
        globeMesh.rotation.y += 0.05 * delta;
    }

    if (controls) controls.update();
    if (renderer && scene && camera) renderer.render(scene, camera);
}

// Initialize on window load
window.addEventListener('load', init);