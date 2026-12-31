const globeShell = document.getElementById('globeShell');

if (!globeShell) {
  console.warn('Globe shell not found.');
} else {
  const cities = [
    ['Tokyo', 35.68, 139.69], ['Osaka', 34.69, 135.50], ['Seoul', 37.57, 126.98],
    ['Beijing', 39.90, 116.41], ['Shanghai', 31.23, 121.47], ['Hong Kong', 22.32, 114.17],
    ['Taipei', 25.03, 121.57], ['Manila', 14.60, 120.98], ['Bangkok', 13.76, 100.50],
    ['Singapore', 1.35, 103.82], ['Jakarta', -6.21, 106.85], ['Kuala Lumpur', 3.14, 101.69],
    ['Hanoi', 21.03, 105.85], ['Ho Chi Minh City', 10.82, 106.63], ['Mumbai', 19.08, 72.88],
    ['New Delhi', 28.61, 77.21], ['Dhaka', 23.81, 90.41], ['Karachi', 24.86, 67.01],
    ['Kathmandu', 27.72, 85.32], ['Dubai', 25.20, 55.27], ['Riyadh', 24.71, 46.68],
    ['Istanbul', 41.01, 28.98], ['Moscow', 55.76, 37.62], ['London', 51.51, -0.13],
    ['Paris', 48.86, 2.35], ['Berlin', 52.52, 13.41], ['Rome', 41.90, 12.50],
    ['Madrid', 40.42, -3.70], ['Lisbon', 38.72, -9.14], ['Amsterdam', 52.37, 4.90],
    ['Stockholm', 59.33, 18.07], ['Athens', 37.98, 23.73], ['Cairo', 30.04, 31.24],
    ['Lagos', 6.52, 3.38], ['Nairobi', -1.29, 36.82], ['Johannesburg', -26.20, 28.05],
    ['New York', 40.71, -74.01], ['Los Angeles', 34.05, -118.24], ['Chicago', 41.88, -87.63],
    ['San Francisco', 37.77, -122.42], ['Seattle', 47.61, -122.33], ['Vancouver', 49.28, -123.12],
    ['Toronto', 43.65, -79.38], ['Mexico City', 19.43, -99.13], ['Havana', 23.11, -82.37],
    ['Panama City', 8.98, -79.52], ['Bogota', 4.71, -74.07], ['Lima', -12.05, -77.04],
    ['Santiago', -33.45, -70.67], ['Buenos Aires', -34.60, -58.38], ['Rio de Janeiro', -22.91, -43.17],
    ['Sao Paulo', -23.55, -46.63], ['Brasilia', -15.79, -47.88], ['Sydney', -33.87, 151.21],
    ['Melbourne', -37.81, 144.96], ['Perth', -31.95, 115.86], ['Auckland', -36.85, 174.76],
  ];

  const setupFallbackGlobe = () => {
    const shell = document.createElement('div');
    shell.className = 'globe-canvas-shell';
    shell.setAttribute('aria-label', 'Interactive Earth globe. Move the pointer to see the nearest major city.');
    globeShell.appendChild(shell);
    globeShell.parentElement?.removeAttribute('aria-hidden');

    const canvas = document.createElement('canvas');
    canvas.className = 'globe-fallback-canvas';
    shell.appendChild(canvas);

    const tooltip = document.createElement('div');
    tooltip.className = 'globe-city-tooltip';
    tooltip.setAttribute('role', 'status');
    tooltip.setAttribute('aria-live', 'polite');
    tooltip.hidden = true;
    shell.appendChild(tooltip);

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not available for the globe fallback.');

    const continents = [
      [[72,-165],[62,-145],[58,-132],[52,-128],[48,-124],[42,-124],[32,-117],[24,-108],[16,-98],[8,-82],[20,-78],[26,-80],[30,-81],[39,-74],[48,-67],[55,-60],[63,-66],[70,-85]],
      [[12,-81],[8,-77],[2,-78],[-5,-80],[-14,-76],[-23,-71],[-35,-72],[-45,-67],[-54,-70],[-50,-58],[-38,-53],[-25,-48],[-10,-40],[-2,-50],[5,-60],[10,-70]],
      [[36,-10],[44,-9],[50,-5],[58,-7],[61,2],[57,8],[54,14],[49,19],[45,16],[42,8],[37,3]],
      [[70,-10],[72,25],[68,45],[63,60],[58,75],[55,90],[52,105],[48,120],[42,132],[35,140],[28,132],[22,120],[10,108],[5,98],[10,82],[20,73],[27,65],[35,52],[40,42],[45,30],[50,20],[58,25],[65,15]],
      [[37,-17],[33,-5],[28,5],[20,10],[13,17],[5,10],[-5,12],[-12,14],[-20,17],[-28,20],[-35,18],[-34,28],[-25,33],[-12,40],[0,42],[10,40],[20,35],[30,32],[35,25]],
      [[-11,112],[-16,115],[-22,114],[-27,117],[-35,120],[-39,132],[-35,145],[-27,153],[-18,148],[-12,135]],
      [[83,-40],[78,-20],[70,-25],[60,-45],[62,-55],[72,-58],[80,-50]],
      [[25,45],[20,52],[12,50],[12,44],[18,40]],
    ];
    const rotation = { longitude: 0.35, latitude: 0 };
    const drag = { active: false, x: 0, y: 0, longitude: 0, latitude: 0 };
    let bounds = { width: 0, height: 0, radius: 0, dpr: 1 };
    let lastPointer = null;
    let animationFrame;

    const resize = () => {
      const rect = shell.getBoundingClientRect();
      bounds.width = rect.width;
      bounds.height = rect.height;
      bounds.dpr = Math.min(window.devicePixelRatio || 1, 2);
      bounds.radius = Math.min(rect.width, rect.height) * 0.46;
      canvas.width = Math.round(rect.width * bounds.dpr);
      canvas.height = Math.round(rect.height * bounds.dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      context.setTransform(bounds.dpr, 0, 0, bounds.dpr, 0, 0);
    };

    const project = (latitude, longitude, cx, cy, radius) => {
      const lat = latitude * Math.PI / 180;
      const lon = (longitude + rotation.longitude * 180 / Math.PI) * Math.PI / 180;
      const x = Math.cos(lat) * Math.sin(lon);
      const y = Math.sin(lat) * Math.cos(rotation.latitude) - Math.cos(lat) * Math.cos(lon) * Math.sin(rotation.latitude);
      const z = Math.sin(lat) * Math.sin(rotation.latitude) + Math.cos(lat) * Math.cos(lon) * Math.cos(rotation.latitude);
      return { x: cx + x * radius, y: cy - y * radius, z };
    };

    const draw = () => {
      const { width, height, radius } = bounds;
      if (!width || !height || !radius) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      const cx = width / 2;
      const cy = height / 2;
      context.clearRect(0, 0, width, height);

      const ocean = context.createRadialGradient(cx - radius * 0.34, cy - radius * 0.42, radius * 0.04, cx, cy, radius);
      ocean.addColorStop(0, '#67b9eb');
      ocean.addColorStop(0.52, '#12649f');
      ocean.addColorStop(0.82, '#07325d');
      ocean.addColorStop(1, '#020a18');
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fillStyle = ocean;
      context.fill();

      context.save();
      context.beginPath();
      context.arc(cx, cy, radius * 0.994, 0, Math.PI * 2);
      context.clip();

      for (const [index, points] of continents.entries()) {
        const center = points.reduce((sum, point) => sum + point[1], 0) / points.length;
        const centerLat = points.reduce((sum, point) => sum + point[0], 0) / points.length;
        if (project(centerLat, center, cx, cy, radius).z < -0.15) continue;

        context.beginPath();
        points.forEach(([latitude, longitude], pointIndex) => {
          const point = project(latitude, longitude, cx, cy, radius);
          if (pointIndex === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        });
        context.closePath();
        const land = context.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
        land.addColorStop(0, index % 2 ? '#c1ad79' : '#9a865f');
        land.addColorStop(0.55, index % 2 ? '#658456' : '#81744f');
        land.addColorStop(1, '#d0b77f');
        context.fillStyle = land;
        context.fill();
        context.strokeStyle = 'rgba(25, 50, 49, 0.42)';
        context.lineWidth = Math.max(0.8, radius * 0.004);
        context.stroke();
      }

      for (let index = 0; index < 115; index += 1) {
        const latitude = Math.sin(index * 127.1) * 57;
        const longitude = ((index * 47.7) % 360) - 180;
        const point = project(latitude, longitude, cx, cy, radius);
        if (point.z <= 0.08) continue;
        const scale = 0.25 + (Math.sin(index * 12.3) + 1) * 0.24;
        context.beginPath();
        context.ellipse(point.x, point.y, radius * scale * 0.12, radius * scale * 0.038, Math.sin(index) * 0.7, 0, Math.PI * 2);
        context.fillStyle = `rgba(242, 249, 255, ${0.08 + scale * 0.22})`;
        context.fill();
      }

      context.restore();

      const edge = context.createRadialGradient(cx - radius * 0.28, cy - radius * 0.35, radius * 0.45, cx, cy, radius * 1.03);
      edge.addColorStop(0, 'rgba(0, 0, 0, 0)');
      edge.addColorStop(0.72, 'rgba(0, 0, 0, 0.06)');
      edge.addColorStop(0.94, 'rgba(0, 0, 0, 0.34)');
      edge.addColorStop(1, 'rgba(111, 183, 255, 0.55)');
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fillStyle = edge;
      context.fill();

      if (!drag.active) rotation.longitude += 0.0006;
      if (lastPointer) updateTooltip(lastPointer);
      animationFrame = requestAnimationFrame(draw);
    };

    const updateTooltip = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left - bounds.width / 2) / bounds.radius;
      const y = -(event.clientY - rect.top - bounds.height / 2) / bounds.radius;
      if (x * x + y * y > 1) {
        tooltip.hidden = true;
        return;
      }

      const latitude = Math.asin(Math.max(-1, Math.min(1, y))) * 180 / Math.PI;
      const longitude = Math.asin(Math.max(-1, Math.min(1, x / Math.sqrt(Math.max(0.001, 1 - y * y))))) * 180 / Math.PI
        - rotation.longitude * 180 / Math.PI;
      const lat = latitude * Math.PI / 180;
      const lon = longitude * Math.PI / 180;
      let nearestCity = cities[0][0];
      let nearestDistance = Infinity;

      for (const [name, cityLatitude, cityLongitude] of cities) {
        const cityLat = cityLatitude * Math.PI / 180;
        const cityLon = cityLongitude * Math.PI / 180;
        const distance = Math.acos(Math.max(-1, Math.min(1,
          Math.sin(lat) * Math.sin(cityLat) + Math.cos(lat) * Math.cos(cityLat) * Math.cos(lon - cityLon)
        )));
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestCity = name;
        }
      }

      tooltip.textContent = nearestCity;
      tooltip.hidden = false;
      tooltip.style.left = `${Math.max(8, Math.min(event.clientX - rect.left + 12, rect.width - tooltip.offsetWidth - 8))}px`;
      tooltip.style.top = `${Math.max(8, Math.min(event.clientY - rect.top + 12, rect.height - tooltip.offsetHeight - 8))}px`;
    };

    resize();
    const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(shell);
    else window.addEventListener('resize', resize);

    shell.addEventListener('pointermove', (event) => {
      lastPointer = event;
      if (!drag.active) updateTooltip(event);
      else tooltip.hidden = true;
      if (!drag.active) return;
      rotation.longitude = drag.longitude - (event.clientX - drag.x) * 0.005;
      rotation.latitude = Math.max(-1.1, Math.min(1.1, drag.latitude + (event.clientY - drag.y) * 0.005));
    });
    shell.addEventListener('pointerdown', (event) => {
      drag.active = true;
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.longitude = rotation.longitude;
      drag.latitude = rotation.latitude;
      tooltip.hidden = true;
      shell.setPointerCapture(event.pointerId);
    });
    const stopDrag = () => {
      drag.active = false;
      tooltip.hidden = true;
    };
    shell.addEventListener('pointerup', stopDrag);
    shell.addEventListener('pointercancel', stopDrag);
    shell.addEventListener('pointerleave', stopDrag);
    animationFrame = requestAnimationFrame(draw);
  };

  const setupGlobe = async () => {
    if (!window.THREE) {
      const cdnUrls = [
        'https://raw.githubusercontent.com/mrdoob/three.js/r160/build/three.min.js',
        'https://unpkg.com/three@0.160.1/build/three.min.js',
        'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js',
      ];
      let lastError;

      for (const src of cdnUrls) {
        try {
          await new Promise((resolve, reject) => {
            const appendScript = (scriptUrl, objectUrl) => {
              const script = document.createElement('script');
              script.src = scriptUrl;
              script.async = true;
              script.onload = () => {
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                resolve();
              };
              script.onerror = () => {
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                script.remove();
                reject(new Error(`Failed to load Three.js from ${src}`));
              };
              document.head.appendChild(script);
            };

            if (src.startsWith('https://raw.githubusercontent.com/')) {
              fetch(src)
                .then((response) => {
                  if (!response.ok) throw new Error(`Three.js request failed with ${response.status}`);
                  return response.blob();
                })
                .then((blob) => {
                  const objectUrl = URL.createObjectURL(new Blob([blob], { type: 'text/javascript' }));
                  appendScript(objectUrl, objectUrl);
                })
                .catch(reject);
              return;
            }

            appendScript(src);
          });
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (!window.THREE) {
        console.warn('Three.js could not be loaded. Using the local canvas globe instead.', lastError);
        setupFallbackGlobe();
        return;
      }
    }

    const THREE = window.THREE;

    const shell = document.createElement('div');
    shell.className = 'globe-canvas-shell';
    shell.setAttribute('aria-label', 'Interactive Earth globe. Move the pointer to see the nearest major city.');
    globeShell.appendChild(shell);
    globeShell.parentElement?.removeAttribute('aria-hidden');

    const cityTooltip = document.createElement('div');
    cityTooltip.className = 'globe-city-tooltip';
    cityTooltip.setAttribute('role', 'status');
    cityTooltip.setAttribute('aria-live', 'polite');
    cityTooltip.hidden = true;
    shell.appendChild(cityTooltip);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, shell.clientWidth / shell.clientHeight || 1, 0.1, 1000);
    camera.position.set(0, 0, 6.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    shell.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.8);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(2.7, 2.2, 3.6);

    const fillLight = new THREE.DirectionalLight(0x9fc9f1, 0.55);
    fillLight.position.set(-3.4, -1.2, 2.8);

    scene.add(ambient, keyLight, fillLight);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const globeTexture = new THREE.TextureLoader().load(
      'https://raw.githubusercontent.com/vasturiano/three-globe/master/example/img/earth-blue-marble.jpg',
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      },
      undefined,
      () => {
        console.warn('Failed to load globe texture. Falling back to flat globe styling.');
      }
    );

    const sphereGeometry = new THREE.SphereGeometry(1.58, 128, 128);
    const sphereMaterial = new THREE.MeshBasicMaterial({ map: globeTexture });

    const globe = new THREE.Mesh(sphereGeometry, sphereMaterial);
    globeGroup.add(globe);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.66, 64, 64),
      new THREE.MeshBasicMaterial({
        color: 0x4aaeff,
        transparent: true,
        opacity: 0.08,
        side: THREE.BackSide,
      })
    );
    globeGroup.add(atmosphere);

    const state = {
      rotationY: 2.2,
      rotationX: 0,
      targetRotationY: 2.2,
      targetRotationX: 0,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
      lastX: 2.2,
      lastY: 0,
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let currentCity = '';

    const findNearestCity = (latitude, longitude) => {
      const lat = THREE.MathUtils.degToRad(latitude);
      const lon = THREE.MathUtils.degToRad(longitude);
      let nearestCity = cities[0][0];
      let nearestDistance = Infinity;

      for (const [name, cityLatitude, cityLongitude] of cities) {
        const cityLat = THREE.MathUtils.degToRad(cityLatitude);
        const cityLon = THREE.MathUtils.degToRad(cityLongitude);
        const cosineDistance = Math.sin(lat) * Math.sin(cityLat)
          + Math.cos(lat) * Math.cos(cityLat) * Math.cos(lon - cityLon);
        const distance = Math.acos(THREE.MathUtils.clamp(cosineDistance, -1, 1));
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestCity = name;
        }
      }

      return nearestCity;
    };

    const updateCityTooltip = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const [intersection] = raycaster.intersectObject(globe);

      if (!intersection?.uv) {
        cityTooltip.hidden = true;
        return;
      }

      const latitude = intersection.uv.y * 180 - 90;
      const longitude = intersection.uv.x * 360 - 180;
      const nearestCity = findNearestCity(latitude, longitude);
      if (nearestCity !== currentCity) {
        cityTooltip.textContent = nearestCity;
        currentCity = nearestCity;
      }
      cityTooltip.hidden = false;
      cityTooltip.style.left = `${Math.max(8, Math.min(event.clientX - rect.left + 12, rect.width - cityTooltip.offsetWidth - 8))}px`;
      cityTooltip.style.top = `${Math.max(8, Math.min(event.clientY - rect.top + 12, rect.height - cityTooltip.offsetHeight - 8))}px`;
    };

    const onResize = () => {
      const { clientWidth, clientHeight } = shell;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      const targetDiameter = Math.min(clientWidth, clientHeight) * 0.88;
      camera.position.z = (clientHeight * 1.58)
        / (targetDiameter * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight, false);
    };

    const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
    if (resizeObserver) {
      resizeObserver.observe(shell);
    } else {
      window.addEventListener('resize', onResize);
    }
    onResize();

    const render = () => {
      if (!state.isDragging) {
        state.rotationY += 0.0008;
      } else {
        state.rotationY += (state.targetRotationY - state.rotationY) * 0.08;
      }

      state.rotationX += (state.targetRotationX - state.rotationX) * 0.08;
      globe.rotation.y = state.rotationY;
      globe.rotation.x = state.rotationX;
      atmosphere.rotation.y = state.rotationY * 0.9;
      renderer.render(scene, camera);
      requestAnimationFrame(render);
    };

    shell.addEventListener('pointerdown', (event) => {
      state.isDragging = true;
      cityTooltip.hidden = true;
      state.dragStartX = event.clientX;
      state.dragStartY = event.clientY;
      state.lastX = state.rotationY;
      state.lastY = state.rotationX;
      shell.setPointerCapture(event.pointerId);
    });

    shell.addEventListener('pointermove', (event) => {
      if (!state.isDragging) {
        updateCityTooltip(event);
        return;
      }
      cityTooltip.hidden = true;
      const deltaX = (event.clientX - state.dragStartX) * 0.006;
      const deltaY = (event.clientY - state.dragStartY) * 0.004;
      state.targetRotationY = state.lastX - deltaX;
      state.targetRotationX = THREE.MathUtils.clamp(state.lastY + deltaY, -0.9, 0.9);
    });

    const stopDrag = () => {
      state.isDragging = false;
      state.targetRotationY = state.rotationY;
      state.targetRotationX = state.rotationX;
      cityTooltip.hidden = true;
    };

    shell.addEventListener('pointerup', stopDrag);
    shell.addEventListener('pointerleave', stopDrag);
    shell.addEventListener('pointercancel', stopDrag);

    requestAnimationFrame(render);
  };

  setupGlobe().catch((error) => {
    console.error('Globe setup failed:', error);
  });
}
