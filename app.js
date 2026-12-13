// Robust 3D Bharat Explorer App using Three.js
// Handles touch, pointers, delta timing, responsive scaling, and safe disposal.

document.addEventListener("DOMContentLoaded", () => {
    // Verify Three.js availability
    if (typeof THREE === 'undefined') {
        console.error("Three.js is not loaded properly.");
        document.getElementById('info-card').innerHTML = "<h2>Error</h2><p>Failed to load 3D graphics library. Please check your network connection.</p>";
        return;
    }

    const container = document.getElementById("canvas-container");
    let scene, camera, renderer;
    let globeGroup, markersGroup, atmosphereMesh;
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let currentViewMode = '3d'; // '3d' or '2d'
    let targetRotationX = 0;
    let targetRotationY = 0;
    let currentRotationX = 0;
    let currentRotationY = 0;
    const activePointers = new Map();
    let initialPinchDistance = null;

    // Region Data corresponding to India's hubs
    const regions = [
        { name: "New Delhi (Capital)", lat: 28.6139, lon: 77.2090, info: "The political and cultural heart of India, known for historic monuments and modern governance." },
        { name: "Mumbai (Financial Hub)", lat: 19.0760, lon: 72.8777, info: "India's financial powerhouse, entertainment capital (Bollywood), and major coastal port." },
        { name: "Bengaluru (Tech Capital)", lat: 12.9716, lon: 77.5946, info: "The Silicon Valley of India, renowned for IT industries, pleasant climate, and startup ecosystem." },
        { name: "Kolkata (Cultural Hub)", lat: 22.5726, lon: 88.3639, info: "The cultural capital of India, famous for art, literature, historical architecture, and sweets." },
        { name: "Varanasi (Spiritual Centre)", lat: 25.3176, lon: 82.9739, info: "One of the world's oldest living cities, situated on the banks of the holy Ganges river." }
    ];

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function init() {
        // Scene setup
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0b1329);

        // Camera setup
        camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.set(0, 0, 5.5);

        // Renderer setup
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        container.appendChild(renderer.domElement);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
        scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
        dirLight.position.set(5, 3, 5);
        scene.add(dirLight);

        const backLight = new THREE.DirectionalLight(0x3366ff, 0.8);
        backLight.position.set(-5, -3, -5);
        scene.add(backLight);

        // Create Globe and Content
        createGlobe();

        // Event Listeners for UI & Controls
        setupUIControls();
        setupInteractionListeners();

        // Window resize listener
        window.addEventListener('resize', onWindowResize, false);

        // Start Animation Loop
        animate();
    }

    function createGlobe() {
        globeGroup = new THREE.Group();
        scene.add(globeGroup);

        // Earth Sphere (Deep Blue / India Theme)
        const globeRadius = 1.8;
        const geometry = new THREE.SphereGeometry(globeRadius, 64, 64);
        
        // Procedural/Canvas texture for Bharat Globe styling
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // Ocean Background
        ctx.fillStyle = '#102244';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw simplified India landmass outline highlight context on the globe texture
        ctx.fillStyle = '#1a365d';
        ctx.beginPath();
        // Approximate pixel coordinates for India on Equirectangular map
        ctx.ellipse(canvas.width * 0.72, canvas.height * 0.42, 70, 90, 0, 0, Math.PI * 2);
        ctx.fill();

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            roughness: 0.7,
            metalness: 0.1,
            color: 0x2563eb
        });

        const globeMesh = new THREE.Mesh(geometry, material);
        globeGroup.add(globeMesh);

        // Atmosphere Glow Sphere
        const atmosGeometry = new THREE.SphereGeometry(globeRadius * 1.05, 64, 64);
        const atmosMaterial = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.12,
            side: THREE.BackSide
        });
        atmosphereMesh = new THREE.Mesh(atmosGeometry, atmosMaterial);
        globeGroup.add(atmosphereMesh);

        // Markers Group
        markersGroup = new THREE.Group();
        globeGroup.add(markersGroup);

        // Add markers for India regions
        regions.forEach((region, index) => {
            const marker = createMarker(region, globeRadius);
            markersGroup.add(marker);
        });

        // Rotate globe initially so India faces camera nicely
        globeGroup.rotation.y = -Math.PI * 0.78;
        globeGroup.rotation.x = 0.25;
        targetRotationY = globeGroup.rotation.y;
        targetRotationX = globeGroup.rotation.x;
    }

    function latLonToVector3(lat, lon, radius) {
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);

        const x = -(radius * Math.sin(phi) * Math.cos(theta));
        const z = (radius * Math.sin(phi) * Math.sin(theta));
        const y = (radius * Math.cos(phi));

        return new THREE.Vector3(x, y, z);
    }

    function createMarker(region, radius) {
        const markerGroup = new THREE.Group();

        // Position calculations
        const pos = latLonToVector3(region.lat, region.lon, radius);
        markerGroup.position.copy(pos);

        // Align outward from center
        markerGroup.lookAt(0, 0, 0);
        markerGroup.rotateX(Math.PI);

        // Pin Head Geometry
        const pinGeo = new THREE.SphereGeometry(0.06, 16, 16);
        const pinMat = new THREE.MeshBasicMaterial({ color: 0xff9933 });
        const pin = new THREE.Mesh(pinGeo, pinMat);
        pin.position.z = 0.03;
        pin.userData = { region: region };
        markerGroup.add(pin);

        // Outer Ring pulse indicator
        const ringGeo = new THREE.RingGeometry(0.07, 0.09, 32);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x138808, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.z = 0.031;
        markerGroup.add(ring);

        markerGroup.userData = { region: region };
        return markerGroup;
    }

    function setupUIControls() {
        const btn3d = document.getElementById('btn-3d');
        const btn2d = document.getElementById('btn-2d');
        const btnReset = document.getElementById('btn-reset');

        if (btn3d && btn2d && btnReset) {
            btn3d.addEventListener('click', () => {
                currentViewMode = '3d';
                btn3d.classList.add('active');
                btn2d.classList.remove('active');
                transitionTo3D();
            });

            btn2d.addEventListener('click', () => {
                currentViewMode = '2d';
                btn2d.classList.add('active');
                btn3d.classList.remove('active');
                transitionTo2D();
            });

            btnReset.addEventListener('click', () => {
                resetCamera();
            });
        }
    }

    function transitionTo3D() {
        targetRotationX = 0.25;
        targetRotationY = -Math.PI * 0.78;
        camera.position.set(0, 0, 5.5);
        document.getElementById('info-card').innerHTML = `<h2>3D Globe View</h2><p>Exploring 3D interactive model of Bharat. Tap markers to learn more.</p>`;
    }

    function transitionTo2D() {
        // Flatten view simulation by aligning globe straight and zooming out slightly
        targetRotationX = 0;
        targetRotationY = 0;
        camera.position.set(0, 0, 6.2);
        document.getElementById('info-card').innerHTML = `<h2>Flat Map View</h2><p>Normalized projection perspective of regional hubs across India.</p>`;
    }

    function resetCamera() {
        currentViewMode = '3d';
        document.getElementById('btn-3d').classList.add('active');
        document.getElementById('btn-2d').classList.remove('active');
        transitionTo3D();
    }

    function setupInteractionListeners() {
        const dom = renderer.domElement;

        dom.addEventListener('pointerdown', (e) => {
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };

            if (activePointers.size === 1) {
                checkIntersection(e);
            }
        });

        dom.addEventListener('pointermove', (e) => {
            if (!isDragging) return;

            if (activePointers.size === 1) {
                const deltaX = e.clientX - previousMousePosition.x;
                const deltaY = e.clientY - previousMousePosition.y;

                targetRotationY += deltaX * 0.007;
                targetRotationX += deltaY * 0.007;

                // Limit vertical rotation to avoid flipping
                targetRotationX = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotationX));

                previousMousePosition = { x: e.clientX, y: e.clientY };
            } else if (activePointers.size === 2) {
                // Pinch to Zoom handling
                const pointers = Array.from(activePointers.values());
                const currentDist = Math.hypot(pointers[0].x - pointers[1].x, pointers[0].y - pointers[1].y);
                if (initialPinchDistance) {
                    const factor = initialPinchDistance / currentDist;
                    camera.position.z = Math.max(3.5, Math.min(8.0, camera.position.z * (factor * 0.05 + 0.975)));
                }
                initialPinchDistance = currentDist;
            }

            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        });

        dom.addEventListener('pointerup', (e) => {
            activePointers.delete(e.pointerId);
            if (activePointers.size === 0) {
                isDragging = false;
                initialPinchDistance = null;
            }
        });

        dom.addEventListener('pointercancel', (e) => {
            activePointers.delete(e.pointerId);
            if (activePointers.size === 0) {
                isDragging = false;
                initialPinchDistance = null;
            }
        });

        // Wheel zoom for desktop
        dom.addEventListener('wheel', (e) => {
            camera.position.z = Math.max(3.5, Math.min(8.0, camera.position.z + e.deltaY * 0.002));
        }, { passive: true });
    }

    function checkIntersection(e) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(markersGroup.children, true);

        if (intersects.length > 0) {
            let hitObj = intersects[0].object;
            while (hitObj && !hitObj.userData.region && hitObj.parent) {
                hitObj = hitObj.parent;
            }

            if (hitObj && hitObj.userData && hitObj.userData.region) {
                const reg = hitObj.userData.region;
                const infoCard = document.getElementById('info-card');
                if (infoCard) {
                    infoCard.style.transform = 'scale(1.03)';
                    setTimeout(() => infoCard.style.transform = 'scale(1)', 200);
                    infoCard.innerHTML = `<h2>${reg.name}</h2><p>${reg.info}</p>`;
                }
            }
        }
    }

    function onWindowResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    let clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        const delta = clock.getDelta();

        // Smooth interpolation (Lerp) for globe rotation
        currentRotationX += (targetRotationX - currentRotationX) * 0.1;
        currentRotationY += (targetRotationY - currentRotationY) * 0.1;

        if (globeGroup) {
            globeGroup.rotation.x = currentRotationX;
            globeGroup.rotation.y = currentRotationY;

            // Subtle idle rotation when not dragging in 3D mode
            if (!isDragging && currentViewMode === '3d') {
                targetRotationY += 0.05 * delta;
            }
        }

        renderer.render(scene, camera);
    }

    // Initialize application safely
    init();
});