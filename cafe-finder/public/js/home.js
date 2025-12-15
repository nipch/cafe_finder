window.map = null;
window.userMarker = null;
window.markersLayer = null;
window.searchCircle = null;
window.userLocation = null;
window.watchId = null;
window.accuracyCircle = null;
window.positionHistory = [];
window.lastUpdateTime = null;
window.autoCenter = true;
window.isTrackingActive = false;

const FOURSQUARE_API_KEY = 'fsq336jjzkttikrUNPGCg7pF9W5q6/at1MLNnObTbe/tMWU=';

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM fully loaded');
    try {
        initMap();
        console.log('Map initialized successfully');
    } catch (error) {
        console.error('Error initializing map:', error);
        showNotification('Error initializing map. Please refresh the page.', 'error');
    }
    try {
        loadFavorites();
        console.log('Favorites loaded successfully');
    } catch (error) {
        console.error('Error loading favorites:', error);
    }
    setupMobileMenuToggle();
    window.addEventListener('resize', function() {
        if (window.map) {
            window.map.invalidateSize();
        }
    });
    handleUrlParameters();
});

function saveUserCoordinates(lat, lng, accuracy) {
    try {
        const locationData = {
            lat: lat,
            lng: lng,
            accuracy: accuracy || 0,
            timestamp: Date.now()
        };
        localStorage.setItem('cafeFinderUserCoordinates', JSON.stringify(locationData));
        console.log(`User coordinates saved: ${lat}, ${lng}`);
    } catch (error) {
        console.error("Error saving user coordinates:", error);
    }
}

function getSavedCoordinates() {
    try {
        const data = localStorage.getItem('cafeFinderUserCoordinates');
        if (!data) return null;
        const locationData = JSON.parse(data);
        if (Date.now() - locationData.timestamp > 30 * 60 * 1000) {
            console.log("Saved coordinates are too old, requesting fresh location");
            return null;
        }
        return {
            lat: locationData.lat,
            lng: locationData.lng,
            accuracy: locationData.accuracy
        };
    } catch (error) {
        console.error("Error retrieving saved coordinates:", error);
        return null;
    }
}

function storeUserLocation(lat, lng, accuracy) {
    const locationData = {
        lat: lat,
        lng: lng,
        accuracy: accuracy,
        timestamp: new Date().getTime()
    };
    localStorage.setItem('cafeFinderUserLocation', JSON.stringify(locationData));
}

function getStoredUserLocation() {
    const locationJson = localStorage.getItem('cafeFinderUserLocation');
    if (!locationJson) return null;
    try {
        const locationData = JSON.parse(locationJson);
        const now = new Date().getTime();
        if (now - locationData.timestamp < 30 * 60 * 1000) {
            return [locationData.lat, locationData.lng];
        }
    } catch (e) {
        console.error("Error parsing stored location:", e);
    }
    return null;
}

function setupMobileMenuToggle() {
    const menuToggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('nav');
    if (menuToggle && nav) {
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            nav.classList.toggle('active');
            menuToggle.classList.toggle('active');
        });
    }
    document.addEventListener('click', function(event) {
        const nav = document.querySelector('nav');
        const menuToggle = document.querySelector('.menu-toggle');
        if (nav && menuToggle && !nav.contains(event.target) && !menuToggle.contains(event.target) && nav.classList.contains('active')) {
            nav.classList.remove('active');
            menuToggle.classList.remove('active');
        }
    });
    if (window.matchMedia('(max-width: 768px)').matches) {
        const dropdowns = document.querySelectorAll('.dropdown');
        dropdowns.forEach(dropdown => {
            const userIcon = dropdown.querySelector('.user-icon');
            const dropdownContent = dropdown.querySelector('.dropdown-content');
            if (userIcon && dropdownContent) {
                userIcon.addEventListener('click', function(e) {
                    e.stopPropagation();
                    document.querySelectorAll('.dropdown-content').forEach(content => {
                        if (content !== dropdownContent) {
                            content.style.display = 'none';
                        }
                    });
                    dropdownContent.style.display = dropdownContent.style.display === 'block' ? 'none' : 'block';
                });
            }
        });
    }
}

function initMap() {
    console.log('Initializing map...');
    const mapContainer = document.getElementById('map');
    if (!mapContainer) {
        console.error('Map container not found!');
        showNotification('Error: Map container not found!', 'error');
        return;
    }
    mapContainer.style.width = '100%';
    mapContainer.style.height = '100%';
    const defaultLocation = [-6.2088, 106.8456];
    window.map = L.map('map', {
        zoomControl: false
    }).setView(defaultLocation, 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(window.map);
    L.control.zoom({
        position: 'topright'
    }).addTo(window.map);
    window.markersLayer = L.markerClusterGroup({
        disableClusteringAtZoom: 14,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        iconCreateFunction: function(cluster) {
            return L.divIcon({
                html: `<div class="cluster-icon">${cluster.getChildCount()}</div>`,
                className: 'marker-cluster-custom',
                iconSize: L.point(40, 40)
            });
        }
    });
    window.map.addLayer(window.markersLayer);
    setupEventListeners();
    addLocationButton();
    addTrackingControl();
    addAutoCenterControl();
    setTimeout(function() {
        window.map.invalidateSize(true);
    }, 100);
    initializeUserLocation();
}

function initializeUserLocation() {
    const storedLocation = getStoredUserLocation();
    if (storedLocation) {
        window.userLocation = storedLocation;
        updateUserLocationOnMap(storedLocation[0], storedLocation[1], 500);
        getUserLocationHighAccuracy(false);
        if (window.trackingControl) {
            setTimeout(() => {
                toggleTracking(window.trackingControl);
            }, 2000);
        }
    } else {
        getUserLocationHighAccuracy(true);
    }
}

function setupEventListeners() {
    const searchButton = document.getElementById("search-button");
    if (searchButton) {
        searchButton.addEventListener("click", handleSearch);
    }
    const quickSearchButton = document.getElementById("quick-search-button");
    if (quickSearchButton) {
        quickSearchButton.addEventListener("click", handleQuickSearch);
    }
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
        searchInput.addEventListener("keypress", function(event) {
            if (event.key === "Enter") {
                event.preventDefault();
                handleQuickSearch();
            }
        });
    }
    const viewButtons = document.querySelectorAll('.view-btn');
    const resultsContainer = document.getElementById('results-container');
    if (viewButtons.length > 0 && resultsContainer) {
        viewButtons.forEach(button => {
            button.addEventListener('click', function() {
                viewButtons.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                const viewType = this.getAttribute('data-view');
                resultsContainer.className = `results-container ${viewType}-view`;
            });
        });
    }
    const radiusSlider = document.getElementById('radius');
    const radiusValue = document.getElementById('radius-value');
    if (radiusSlider && radiusValue) {
        radiusSlider.addEventListener('input', function() {
            radiusValue.textContent = this.value;
        });
    }
}

function addLocationButton() {
    const locationControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function(map) {
            const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-custom');
            container.style.backgroundColor = 'white';
            container.style.width = '34px';
            container.style.height = '34px';
            container.style.cursor = 'pointer';
            container.style.display = 'flex';
            container.style.alignItems = 'center';
            container.style.justifyContent = 'center';
            container.innerHTML = '<i class="fas fa-location-arrow" style="color: #FF8C00; font-size: 16px;"></i>';
            container.title = 'Lokasi Saya (Akurasi Tinggi)';
            container.onclick = function() {
                getUserLocationHighAccuracy(true);
            };
            return container;
        }
    });
    window.map.addControl(new locationControl());
}

function addTrackingControl() {
    const TrackingControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function(map) {
            const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-custom');
            container.style.backgroundColor = 'white';
            container.style.width = '34px';
            container.style.height = '34px';
            container.style.cursor = 'pointer';
            container.style.display = 'flex';
            container.style.alignItems = 'center';
            container.style.justifyContent = 'center';
            container.title = 'Mulai pelacakan lokasi';
            container.setAttribute('data-tracking', 'off');
            container.innerHTML = '<i class="fas fa-crosshairs" style="color: #888; font-size: 16px;"></i>';
            window.trackingControl = container;
            container.onclick = function() {
                toggleTracking(this);
            };
            return container;
        }
    });
    window.map.addControl(new TrackingControl());
}

function toggleTracking(controlElement) {
    const isTracking = controlElement.getAttribute('data-tracking') === 'on';
    if (isTracking) {
        if (window.watchId !== null) {
            navigator.geolocation.clearWatch(window.watchId);
            window.watchId = null;
        }
        controlElement.innerHTML = '<i class="fas fa-crosshairs" style="color: #888; font-size: 16px;"></i>';
        controlElement.setAttribute('data-tracking', 'off');
        controlElement.title = 'Mulai pelacakan lokasi';
        window.isTrackingActive = false;
        showNotification('Pelacakan lokasi dimatikan', 'info');
    } else {
        enhancedLocationTracking();
        controlElement.innerHTML = '<i class="fas fa-crosshairs" style="color: #4285F4; font-size: 16px;"></i>';
        controlElement.setAttribute('data-tracking', 'on');
        controlElement.title = 'Hentikan pelacakan lokasi';
        window.isTrackingActive = true;
        showNotification('Pelacakan lokasi diaktifkan', 'success');
        if (window.userLocation) {
            window.map.setView(window.userLocation, window.map.getZoom());
        }
    }
}

function addAutoCenterControl() {
    window.autoCenter = true;
    const AutoCenterControl = L.Control.extend({
        options: { position: 'bottomright' },
        onAdd: function(map) {
            const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-custom');
            container.style.backgroundColor = 'white';
            container.style.width = '34px';
            container.style.height = '34px';
            container.style.cursor = 'pointer';
            container.style.display = 'flex';
            container.style.alignItems = 'center';
            container.style.justifyContent = 'center';
            container.innerHTML = '<i class="fas fa-location" style="color: #4285F4; font-size: 16px;"></i>';
            container.title = 'Matikan penjejakan otomatis';
            container.onclick = function() {
                window.autoCenter = !window.autoCenter;
                if (window.autoCenter) {
                    this.innerHTML = '<i class="fas fa-location" style="color: #4285F4; font-size: 16px;"></i>';
                    this.title = 'Matikan penjejakan otomatis';
                    if (window.userLocation) {
                        window.map.panTo(window.userLocation);
                    }
                    showNotification('Penjejakan otomatis aktif', 'info');
                } else {
                    this.innerHTML = '<i class="fas fa-location" style="color: #888; font-size: 16px;"></i>';
                    this.title = 'Aktifkan penjejakan otomatis';
                    showNotification('Penjejakan otomatis nonaktif', 'info');
                }
            };
            return container;
        }
    });
    window.map.addControl(new AutoCenterControl());
}

function enhancedLocationTracking() {
    if (window.watchId !== null) {
        navigator.geolocation.clearWatch(window.watchId);
        window.watchId = null;
    }
    window.positionHistory = [];
    const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
    };
    try {
        window.watchId = navigator.geolocation.watchPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                const timestamp = position.timestamp;
                const speed = position.coords.speed || 0;
                console.log(`Tracking update: ${lat}, ${lng} (accuracy: ${accuracy}m)`);
                if (window.positionHistory.length >= 5) {
                    window.positionHistory.shift();
                }
                window.positionHistory.push({
                    lat, lng, accuracy, timestamp, speed
                });
                let heading = null;
                if (window.positionHistory.length >= 2) {
                    const current = window.positionHistory[window.positionHistory.length - 1];
                    const previous = window.positionHistory[window.positionHistory.length - 2];
                    heading = calculateHeading(
                        previous.lat, previous.lng,
                        current.lat, current.lng
                    );
                }
                const calculatedSpeed = calculateAverageSpeed(window.positionHistory);
                let shouldUpdate = true;
                if (window.userLocation) {
                    const currentDistance = calculateDistance(
                        window.userLocation[0], window.userLocation[1],
                        lat, lng
                    ) * 1000;
                    if (currentDistance < 5 && accuracy > 20) {
                        shouldUpdate = false;
                    }
                    if (!shouldUpdate && window.lastUpdateTime) {
                        const timeSinceUpdate = Date.now() - window.lastUpdateTime;
                        if (timeSinceUpdate > 10000) {
                            shouldUpdate = true;
                        }
                    }
                }
                if (shouldUpdate) {
                    window.lastUpdateTime = Date.now();
                    window.userLocation = [lat, lng];
                    storeUserLocation(lat, lng, accuracy);
                    updateUserLocationOnMap(lat, lng, accuracy, {
                        heading: heading,
                        speed: calculatedSpeed || speed
                    });
                    if (window.isTrackingActive && window.autoCenter) {
                        window.map.panTo([lat, lng]);
                    }
                }
            },
            (error) => {
                console.error("Location tracking error:", error.message);
                if (error.code === 1 && window.trackingControl) {
                    window.trackingControl.innerHTML = '<i class="fas fa-crosshairs" style="color: #888; font-size: 16px;"></i>';
                    window.trackingControl.setAttribute('data-tracking', 'off');
                    window.trackingControl.title = 'Mulai pelacakan lokasi';
                    window.isTrackingActive = false;
                    showNotification('Akses lokasi ditolak', 'error');
                }
            },
            options
        );
        if (!window.watchId) {
            throw new Error("Failed to start location tracking");
        }
    } catch (error) {
        console.error("Error starting location tracking:", error);
        showNotification("Gagal memulai pelacakan lokasi", "error");
        if (window.trackingControl) {
            window.trackingControl.innerHTML = '<i class="fas fa-crosshairs" style="color: #888; font-size: 16px;"></i>';
            window.trackingControl.setAttribute('data-tracking', 'off');
            window.trackingControl.title = 'Mulai pelacakan lokasi';
        }
        window.isTrackingActive = false;
    }
}

function calculateHeading(lat1, lon1, lat2, lon2) {
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const λ1 = lon1 * Math.PI / 180;
    const λ2 = lon2 * Math.PI / 180;
    const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
    const θ = Math.atan2(y, x);
    let heading = (θ * 180 / Math.PI + 360) % 360;
    return heading;
}

function calculateAverageSpeed(positions) {
    if (positions.length < 2) return 0;
    const oldest = positions[0];
    const latest = positions[positions.length - 1];
    const distance = calculateDistance(
        oldest.lat, oldest.lng,
        latest.lat, latest.lng
    ) * 1000;
    const timeDiff = (latest.timestamp - oldest.timestamp) / 1000;
    if (timeDiff > 0) {
        return distance / timeDiff;
    }
    return 0;
}

function getUserLocationHighAccuracy(showLoadingIndicator = true) {
    const permissionStatus = localStorage.getItem('locationPermissionStatus');
    if (permissionStatus === 'denied') {
        console.log('Location permission was previously denied');
        showNotification('Akses lokasi telah ditolak sebelumnya. Gunakan menu pengaturan browser untuk mengizinkan lokasi.', 'warning');
        if (window.searchCircle && !window.userLocation) {
            searchFoursquare([-6.2088, 106.8456], 'cafe');
        }
        return;
    }
    const savedCoords = getSavedCoordinates();
    if (savedCoords) {
        console.log(`Using saved coordinates: ${savedCoords.lat}, ${savedCoords.lng}`);
        window.userLocation = [savedCoords.lat, savedCoords.lng];
        updateUserLocationOnMap(savedCoords.lat, savedCoords.lng, savedCoords.accuracy || 500);
        showLoadingIndicator = false;
    }
    if (showLoadingIndicator) {
        showLoading('Mencari lokasi Anda dengan akurasi tinggi...');
    }
    if (window.watchId !== null) {
        navigator.geolocation.clearWatch(window.watchId);
        window.watchId = null;
    }
    if (navigator.geolocation) {
        const options = {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        };
        window.watchId = navigator.geolocation.watchPosition(
            function(position) {
                localStorage.setItem('locationPermissionStatus', 'granted');
                handlePositionSuccess(position);
            },
            function(error) {
                if (error.code === 1) {
                    localStorage.setItem('locationPermissionStatus', 'denied');
                }
                handlePositionError(error);
            },
            options
        );
        navigator.geolocation.getCurrentPosition(
            function(position) {
                localStorage.setItem('locationPermissionStatus', 'granted');
                handlePositionSuccess(position);
            },
            function(error) {
                if (error.code === 1) {
                    localStorage.setItem('locationPermissionStatus', 'denied');
                }
                handlePositionError(error);
            },
            options
        );
        setTimeout(() => {
            if (!window.userLocation) {
                console.warn('Timeout waiting for accurate location, using default');
                handlePositionError({ code: 3, message: 'Location timeout' });
            }
        }, 20000);
    } else {
        handlePositionError({
            code: 0,
            message: "Geolocation not supported by this browser"
        });
    }
}

function handlePositionSuccess(position) {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    const accuracy = position.coords.accuracy;
    if (accuracy > 100) {
        console.warn(`Waiting for better accuracy (current: ${accuracy}m)`);
        return;
    }
    console.log(`Location received: ${lat}, ${lng} (accuracy: ${accuracy}m)`);
    saveUserCoordinates(lat, lng, accuracy);
    window.userLocation = [lat, lng];
    updateUserLocationOnMap(lat, lng, accuracy);
    hideLoading();
    if (!window.searchCircle) {
        searchFoursquare(window.userLocation, 'cafe');
    }
}

function handlePositionError(error) {
    console.error("Error getting location:", error.message);
    let errorMessage = "Gagal mendapatkan lokasi Anda.";
    switch(error.code) {
        case 1:
            errorMessage = "Akses lokasi ditolak. Mohon izinkan akses lokasi di pengaturan browser Anda.";
            break;
        case 2:
            errorMessage = "Lokasi tidak tersedia. Pastikan GPS Anda aktif dan coba lagi.";
            break;
        case 3:
            errorMessage = "Waktu pencarian lokasi habis. Coba lagi.";
            break;
    }
    showNotification(errorMessage, 'error');
    hideLoading();
    searchFoursquare([-6.2088, 106.8456], 'cafe');
}

function updateUserLocationOnMap(lat, lng, accuracy, extras = {}) {
    if (!window.map) {
        console.error("Map not initialized in updateUserLocationOnMap");
        return;
    }
    const currentZoom = window.map.getZoom();
    const defaultZoom = 15;
    if (window.autoCenter || !window.userMarker) {
        if (currentZoom < defaultZoom) {
            window.map.setView([lat, lng], defaultZoom);
        } else {
            window.map.panTo([lat, lng]);
        }
    }
    if (window.userMarker) {
        window.map.removeLayer(window.userMarker);
    }
    if (window.accuracyCircle) {
        window.map.removeLayer(window.accuracyCircle);
    }
    window.accuracyCircle = L.circle([lat, lng], {
        radius: accuracy,
        color: '#4285F4',
        fillColor: '#4285F4',
        fillOpacity: 0.15,
        weight: 1
    }).addTo(window.map);
    let markerHtml = `
        <div style="
            background-color: #4285F4;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
        "></div>
        <div style="
            background-color: rgba(66, 133, 244, 0.3);
            width: 40px;
            height: 40px;
            border-radius: 50%;
            position: absolute;
            top: -15px;
            left: -15px;
            animation: pulse 2s infinite;
        "></div>
    `;
    if (extras.heading !== null && extras.heading !== undefined) {
        markerHtml += `
            <div style="
                position: absolute;
                width: 0;
                height: 0;
                top: -30px;
                left: 0;
                border-left: 8px solid transparent;
                border-right: 8px solid transparent;
                border-bottom: 16px solid #4285F4;
                transform: rotate(${extras.heading}deg);
                transform-origin: center 24px;
            "></div>
        `;
    }
    const locationIcon = L.divIcon({
        className: 'user-location-marker',
        html: markerHtml,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });
    window.userMarker = L.marker([lat, lng], {
        icon: locationIcon
    }).addTo(window.map);
    let speedText = '';
    if (extras.speed && extras.speed > 0) {
        const speedKmh = (extras.speed * 3.6).toFixed(1);
        speedText = `<p><i class="fas fa-tachometer-alt"></i> Kecepatan: ${speedKmh} km/h</p>`;
    }
    window.userMarker.bindPopup(`
        <div class="popup-content">
            <strong>Lokasi Anda</strong><br>
            Akurasi: ${Math.round(accuracy)} meter
            ${speedText}
            <p><small>Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)}</small></p>
        </div>
    `);
}

function verifyCoordinates(place, callback) {
    const address = encodeURIComponent(place.address || place.name);
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${address}&limit=1`)
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                place.lat = parseFloat(data[0].lat);
                place.lon = parseFloat(data[0].lon);
            }
            callback(place);
        })
        .catch(error => {
            console.warn(`Geocoding verification failed for ${place.name}:`, error);
            callback(place);
        });
}

function adjustMarkerPosition(place, existingMarkers) {
    const minDistance = 0.0001;
    let adjustedLat = place.lat;
    let adjustedLon = place.lon;
    existingMarkers.forEach(marker => {
        const distance = calculateDistance(
            marker.getLatLng().lat, marker.getLatLng().lng,
            place.lat, place.lon
        );
        if (distance < minDistance) {
            adjustedLat += minDistance;
            adjustedLon += minDistance;
        }
    });
    return [adjustedLat, adjustedLon];
}

function handleQuickSearch() {
    const searchInput = document.getElementById("search-input");
    if (!searchInput) return;
    const searchValue = searchInput.value;
    if (!searchValue.trim()) {
        showNotification("Silakan masukkan kata kunci pencarian", "warning");
        return;
    }
    clearResults();
    showLoading('Mencari...');
    geocodeAndSearch(searchValue);
}

function handleSearch() {
    const searchInput = document.getElementById("search-input");
    const category = document.getElementById("category");
    const location = document.getElementById("location");
    if (!searchInput || !category || !location) return;
    const searchValue = searchInput.value;
    const categoryValue = category.value;
    const locationValue = location.value;
    clearResults();
    showLoading('Mencari...');
    if (searchValue) {
        geocodeAndSearch(searchValue, categoryValue, locationValue);
    } else {
        const searchLocation = getLocationCoordinates(locationValue);
        searchFoursquare(searchLocation, categoryValue !== 'all' ? categoryValue : 'cafe');
    }
}

function geocodeAndSearch(searchInput, category = 'cafe', locationValue = 'all') {
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchInput)}&limit=1`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Geocoding request failed with status ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data && data.length > 0) {
                const searchLocation = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
                searchFoursquare(searchLocation, category !== 'all' ? category : 'cafe');
            } else {
                const defaultLocation = window.userLocation || getLocationCoordinates(locationValue);
                searchFoursquareByQuery(searchInput, defaultLocation);
            }
        })
        .catch(error => {
            console.error("Error with geocoding:", error);
            showNotification("Error during location search: " + error.message, "error");
            hideLoading();
            const defaultLocation = window.userLocation || getLocationCoordinates(locationValue);
            searchFoursquareByQuery(searchInput, defaultLocation);
        });
}

function getLocationCoordinates(locationValue) {
    switch (locationValue) {
        case 'jakarta': return [-6.2088, 106.8456];
        case 'bekasi': return [-6.2382, 106.9756];
        case 'bogor': return [-6.5944, 106.7892];
        case 'depok': return [-6.4025, 106.7942];
        case 'tangerang': return [-6.1783, 106.6319];
        case 'bandung': return [-6.9175, 107.6191];
        case 'cirebon': return [-6.7320, 108.5523];
        case 'semarang': return [-7.0051, 110.4381];
        case 'solo': return [-7.5695, 110.8271];
        case 'yogyakarta': return [-7.7956, 110.3695];
        case 'surabaya': return [-7.2575, 112.7521];
        case 'malang': return [-7.9797, 112.6304];
        default: return window.userLocation || [-6.2088, 106.8456];
    }
}

function searchFoursquare(location, category) {
    if (!window.map) {
        console.error("Map not initialized in searchFoursquare");
        return;
    }
    window.map.setView(location, 14);
    const radius = getSearchRadius();
    const limit = 20;
    if (window.searchCircle) {
        window.map.removeLayer(window.searchCircle);
    }
    window.searchCircle = L.circle(location, {
        radius: radius,
        color: '#FF8C00',
        fillColor: '#FF8C00',
        fillOpacity: 0.05,
        weight: 1
    }).addTo(window.map);
    const url = 'https://api.foursquare.com/v3/places/search';
    const params = new URLSearchParams({
        ll: `${location[0]},${location[1]}`,
        radius: radius,
        categories: getCategoryId(category),
        limit: limit,
        sort: 'DISTANCE'
    });
    fetch(`${url}?${params}`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            Authorization: FOURSQUARE_API_KEY
        }
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`Foursquare API request failed with status ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.results && data.results.length > 0) {
                processFoursquareResults(data.results, location);
                updateResultCount(data.results.length);
                showNotification(`${data.results.length} tempat ditemukan!`, "success");
            } else {
                const resultsContainer = document.getElementById("results-container");
                if (resultsContainer) {
                    resultsContainer.innerHTML = `
                        <div class="no-results">
                            <p>Tidak ada hasil ditemukan. Coba kriteria pencarian yang berbeda.</p>
                        </div>
                    `;
                }
                updateResultCount(0);
                showNotification("Tidak ada hasil ditemukan", "warning");
                hideLoading();
            }
        })
        .catch(error => {
            console.error("Error fetching from Foursquare:", error);
            const resultsContainer = document.getElementById("results-container");
            if (resultsContainer) {
                resultsContainer.innerHTML = `
                    <div class="no-results">
                        <p>Terjadi kesalahan saat mencari. Silakan coba lagi nanti.</p>
                    </div>
                `;
            }
            updateResultCount(0);
            showNotification("Error saat mencari: " + error.message, "error");
            hideLoading();
        });
}

function getSearchRadius() {
    const radiusSlider = document.getElementById('radius');
    if (radiusSlider) {
        return parseInt(radiusSlider.value) * 1000;
    }
    return 2000; // Default 2km untuk presisi lebih tinggi
}

function updateResultCount(count) {
    const resultsCount = document.getElementById('results-count');
    if (resultsCount) {
        resultsCount.textContent = count > 0 ? `${count} tempat ditemukan` : 'Tidak ada hasil';
    }
}

function searchFoursquareByQuery(query, defaultLocation) {
    const url = 'https://api.foursquare.com/v3/places/search';
    const radius = getSearchRadius();
    const params = new URLSearchParams({
        query: query,
        ll: `${defaultLocation[0]},${defaultLocation[1]}`,
        radius: radius,
        limit: 20,
        sort: 'RELEVANCE'
    });
    if (window.searchCircle) {
        window.map.removeLayer(window.searchCircle);
    }
    window.searchCircle = L.circle(defaultLocation, {
        radius: radius,
        color: '#FF8C00',
        fillColor: '#FF8C00',
        fillOpacity: 0.05,
        weight: 1
    }).addTo(window.map);
    fetch(`${url}?${params}`, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            Authorization: FOURSQUARE_API_KEY
        }
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`Foursquare API request failed with status ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.results && data.results.length > 0) {
                processFoursquareResults(data.results, defaultLocation);
                updateResultCount(data.results.length);
                showNotification(`${data.results.length} tempat ditemukan!`, "success");
            } else {
                const resultsContainer = document.getElementById("results-container");
                if (resultsContainer) {
                    resultsContainer.innerHTML = `
                        <div class="no-results">
                            <p>Tidak ada hasil ditemukan. Coba kriteria pencarian yang berbeda.</p>
                        </div>
                    `;
                }
                updateResultCount(0);
                showNotification("Tidak ada hasil ditemukan", "warning");
                hideLoading();
            }
        })
        .catch(error => {
            console.error("Error fetching from Foursquare:", error);
            const resultsContainer = document.getElementById("results-container");
            if (resultsContainer) {
                resultsContainer.innerHTML = `
                    <div class="no-results">
                        <p>Terjadi kesalahan saat mencari. Silakan coba lagi nanti.</p>
                    </div>
                `;
            }
            updateResultCount(0);
            showNotification("Error saat mencari: " + error.message, "error");
            hideLoading();
        });
}

function searchFoursquareById(id) {
    showLoading('Mencari tempat...');
    const url = `https://api.foursquare.com/v3/places/${id}`;
    fetch(url, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            Authorization: FOURSQUARE_API_KEY
        }
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`Foursquare API request failed with status ${response.status}`);
            }
            return response.json();
        })
        .then(place => {
            if (place) {
                clearResults();
                const placeLocation = [place.geocodes.main.latitude, place.geocodes.main.longitude];
                window.map.setView(placeLocation, 17);
                let distance = 0;
                if (window.userLocation) {
                    distance = calculateDistance(
                        window.userLocation[0], window.userLocation[1],
                        placeLocation[0], placeLocation[1]
                    );
                }
                const placeData = {
                    id: place.fsq_id,
                    name: place.name,
                    lat: placeLocation[0],
                    lon: placeLocation[1],
                    address: formatAddress(place.location),
                    categories: place.categories ? place.categories.map(c => c.name).join(', ') : '',
                    distance: distance
                };
                verifyCoordinates(placeData, function(updatedPlace) {
                    getPlacePhotos(place.fsq_id, updatedPlace, function(finalPlace) {
                        addToHistory(finalPlace);
                        const marker = addMarker(finalPlace);
                        marker.bindTooltip(finalPlace.name, { direction: 'top', offset: [0, -10] });
                        marker.openPopup();
                        const mapSection = document.querySelector('.map-section');
                        if (mapSection) {
                            mapSection.scrollIntoView({ behavior: 'smooth' });
                        }
                    });
                });
                showNotification(`Tempat "${place.name}" ditemukan!`, "success");
            } else {
                showNotification("Tempat tidak ditemukan", "error");
            }
            hideLoading();
        })
        .catch(error => {
            console.error("Error fetching place details:", error);
            showNotification("Error saat mencari tempat: " + error.message, "error");
            hideLoading();
        });
}

function getCategoryId(category) {
    const categoryMap = {
        'cafe': '13032',
        'restaurant': '13065',
        'fast_food': '13145',
        'bar': '13003',
        'pub': '13066',
        'ice_cream': '13079',
        'bakery': '13072'
    };
    return categoryMap[category] || '13032';
}

function processFoursquareResults(results, searchLocation) {
    const processedPlaces = new Set();
    const radius = getSearchRadius() / 1000;
    const existingMarkers = window.markersLayer.getLayers();
    results.forEach((place, index) => {
        if (processedPlaces.has(place.fsq_id)) return;
        if (!place.geocodes || !place.geocodes.main ||
            isNaN(place.geocodes.main.latitude) || isNaN(place.geocodes.main.longitude) ||
            Math.abs(place.geocodes.main.latitude) > 90 || Math.abs(place.geocodes.main.longitude) > 180) {
            console.warn(`Invalid coordinates for place ${place.name}`);
            return;
        }
        const placeLocation = [place.geocodes.main.latitude, place.geocodes.main.longitude];
        const distance = calculateDistance(searchLocation[0], searchLocation[1], placeLocation[0], placeLocation[1]);
        if (distance > radius) {
            console.warn(`Place ${place.name} is outside search radius: ${distance} km`);
            return;
        }
        console.log(`Place: ${place.name}, Coords: [${placeLocation[0]}, ${placeLocation[1]}], Distance: ${distance.toFixed(2)} km`);
        const placeData = {
            id: place.fsq_id,
            name: place.name,
            lat: placeLocation[0],
            lon: placeLocation[1],
            address: formatAddress(place.location),
            distance: distance,
            categories: place.categories ? place.categories.map(c => c.name).join(', ') : '',
            photos: place.photos || [],
            animationDelay: index * 100
        };
        verifyCoordinates(placeData, function(updatedPlace) {
            const adjustedPos = adjustMarkerPosition(updatedPlace, existingMarkers);
            updatedPlace.lat = adjustedPos[0];
            updatedPlace.lon = adjustedPos[1];
            if (place.fsq_id) {
                getPlacePhotos(place.fsq_id, updatedPlace, function(finalPlace) {
                    const marker = addMarker(finalPlace);
                    marker.bindTooltip(finalPlace.name, { direction: 'top', offset: [0, -10] });
                    addResultItem(finalPlace);
                });
            } else {
                const marker = addMarker(updatedPlace);
                marker.bindTooltip(updatedPlace.name, { direction: 'top', offset: [0, -10] });
                addResultItem(updatedPlace);
            }
        });
        processedPlaces.add(place.fsq_id);
    });
    hideLoading();
}

function getPlacePhotos(placeId, placeData, callback) {
    const url = `https://api.foursquare.com/v3/places/${placeId}/photos`;
    fetch(url, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            Authorization: FOURSQUARE_API_KEY
        }
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`Foursquare photos API request failed with status ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data && data.length > 0) {
                placeData.photo = `${data[0].prefix}300x200${data[0].suffix}`;
            } else {
                placeData.photo = 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
            }
            callback(placeData);
        })
        .catch(error => {
            console.error("Error fetching photos:", error);
            placeData.photo = 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
            callback(placeData);
        });
}

function formatAddress(location) {
    if (!location) return '';
    const addressParts = [];
    if (location.address) addressParts.push(location.address);
    if (location.locality) addressParts.push(location.locality);
    if (location.postcode) addressParts.push(location.postcode);
    return addressParts.join(', ');
}

function getMarkerIcon(category) {
    let iconColor = '#FF8C00';
    if (category.includes('Restaurant')) iconColor = '#D81B60';
    else if (category.includes('Bar')) iconColor = '#4CAF50';
    return L.divIcon({
        className: 'custom-marker',
        html: `<div class="marker-pin" style="background-color: ${iconColor};"></div>`,
        iconSize: [30, 42],
        iconAnchor: [15, 42]
    });
}

function addMarker(place) {
    const marker = L.marker([place.lat, place.lon], {
        icon: getMarkerIcon(place.categories),
        title: place.name
    });
    const favorites = JSON.parse(localStorage.getItem('cafeFinderFavorites')) || [];
    const isFavorite = favorites.some(fav => fav.id === place.id);
    const favoriteIcon = isFavorite ? 'fas fa-heart' : 'far fa-heart';
    const favoriteColor = isFavorite ? 'color: #FF8C00;' : '';
    let popupContent = `
        <div class="popup-content">
            <h3>${place.name}</h3>
            ${place.address ? `<p><i class="fas fa-map-marker-alt"></i> ${place.address}</p>` : ''}
            ${place.categories ? `<p><i class="fas fa-tags"></i> ${place.categories}</p>` : ''}
            <p><i class="fas fa-walking"></i> ${place.distance.toFixed(2)} km</p>
            <div class="popup-actions">
                <button class="directions-btn" onclick="getDirections(${place.lat}, ${place.lon}, '${place.name.replace(/'/g, "\\'").replace(/"/g, '\\"')}')">
                    <i class="fas fa-directions"></i> Rute
                </button>
                <button class="favorite-btn" onclick="addToFavorites('${place.id}', '${place.name.replace(/'/g, "\\'").replace(/"/g, '\\"')}')">
                    <i class="${favoriteIcon}" style="${favoriteColor}"></i> Favorit
                </button>
            </div>
        </div>
    `;
    marker.bindPopup(popupContent);
    marker.on('click', function() {
        addToHistory(place);
    });
    window.markersLayer.addLayer(marker);
    return marker;
}

function addResultItem(place) {
    const resultsContainer = document.getElementById("results-container");
    if (!resultsContainer) return;
    const initialMessage = resultsContainer.querySelector('.initial-message');
    if (initialMessage) {
        resultsContainer.innerHTML = '';
    }
    const resultItem = document.createElement("div");
    resultItem.className = "result-item";
    resultItem.style.animationDelay = `${place.animationDelay || 0}ms`;
    const favorites = JSON.parse(localStorage.getItem('cafeFinderFavorites')) || [];
    const isFavorite = favorites.some(fav => fav.id === place.id);
    const favoriteIcon = isFavorite ? 'fas fa-heart' : 'far fa-heart';
    const favoriteColor = isFavorite ? 'color: #FF8C00;' : '';
    const photoUrl = place.photo || 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
    resultItem.innerHTML = `
        <div class="result-image" style="background-image: url('${photoUrl}')">
            <div class="result-actions">
                <button class="favorite-btn" onclick="addToFavorites('${place.id}', '${place.name.replace(/'/g, "\\'").replace(/"/g, '\\"')}')">
                    <i class="${favoriteIcon}" style="${favoriteColor}"></i>
                </button>
            </div>
        </div>
        <div class="result-details">
            <h3>${place.name}</h3>
            ${place.address ? `<p><i class="fas fa-map-marker-alt"></i> ${place.address}</p>` : ''}
            ${place.categories ? `<p><i class="fas fa-tags"></i> ${place.categories}</p>` : ''}
            <div class="result-footer">
                <p class="distance"><i class="fas fa-walking"></i> ${place.distance.toFixed(2)} km</p>
                <button class="directions-btn" onclick="getDirections(${place.lat}, ${place.lon}, '${place.name.replace(/'/g, "\\'").replace(/"/g, '\\"')}')">
                    <i class="fas fa-directions"></i> Rute
                </button>
            </div>
        </div>
    `;
    resultItem.addEventListener("click", function(e) {
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'I') {
            return;
        }
        addToHistory(place);
        window.map.setView([place.lat, place.lon], 17);
        window.markersLayer.eachLayer(function(layer) {
            const latlng = layer.getLatLng();
            if (latlng.lat === place.lat && latlng.lng === place.lon) {
                layer.openPopup();
            }
        });
    });
    resultsContainer.appendChild(resultItem);
}

function getDirections(lat, lon, placeName) {
    if (!window.userLocation) {
        showNotification("Lokasi Anda diperlukan untuk mendapatkan rute", "warning");
        getUserLocationHighAccuracy(true);
        return;
    }
    const url = `https://www.google.com/maps/dir/${window.userLocation[0]},${window.userLocation[1]}/${lat},${lon}`;
    window.open(url, '_blank');
}

function addToFavorites(placeId, placeName) {
    let favorites = JSON.parse(localStorage.getItem('cafeFinderFavorites')) || [];
    const existingIndex = favorites.findIndex(fav => fav.id === placeId);
    if (existingIndex >= 0) {
        favorites.splice(existingIndex, 1);
        showNotification(`"${placeName}" dihapus dari favorit!`, "info");
    } else {
        favorites.push({
            id: placeId,
            name: placeName,
            date: new Date().toISOString()
        });
        showNotification(`"${placeName}" ditambahkan ke favorit!`, "success");
    }
    localStorage.setItem('cafeFinderFavorites', JSON.stringify(favorites));
    updateFavoriteIcons();
    loadFavorites();
}

function updateFavoriteIcons() {
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        const onclickAttr = btn.getAttribute('onclick');
        if (!onclickAttr) return;
        const placeId = onclickAttr.split("'")[1];
        const favorites = JSON.parse(localStorage.getItem('cafeFinderFavorites')) || [];
        const isFavorite = favorites.some(fav => fav.id === placeId);
        const icon = btn.querySelector('i');
        if (icon) {
            if (isFavorite) {
                icon.classList.remove('far');
                icon.classList.add('fas');
                icon.style.color = '#FF8C00';
            } else {
                icon.classList.remove('fas');
                icon.classList.add('far');
                icon.style.color = '';
            }
        }
    });
}

function loadFavorites() {
    const favoritesContainer = document.getElementById('favorites-container');
    if (!favoritesContainer) return;
    const favorites = JSON.parse(localStorage.getItem('cafeFinderFavorites')) || [];
    if (favorites.length === 0) {
        favoritesContainer.innerHTML = `
            <div class="initial-message">
                <i class="far fa-heart"></i>
                <p>Tambahkan tempat ke favorit untuk melihatnya di sini</p>
            </div>
        `;
        return;
    }
    favoritesContainer.innerHTML = '';
    favorites.sort((a, b) => new Date(b.date) - new Date(a.date));
    favorites.forEach(favorite => {
        const favoriteItem = document.createElement('div');
        favoriteItem.className = 'favorite-item';
        favoriteItem.innerHTML = `
            <div class="favorite-details">
                <h3>${favorite.name}</h3>
                <p class="favorite-date">Ditambahkan: ${formatDate(favorite.date)}</p>
            </div>
            <div class="favorite-actions">
                <button class="favorite-view-btn" onclick="viewFavorite('${favorite.id}')">
                    <i class="fas fa-map-marker-alt"></i> Lihat
                </button>
                <button class="favorite-remove-btn" onclick="removeFavorite('${favorite.id}', '${favorite.name.replace(/'/g, "\\'").replace(/"/g, '\\"')}')">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;
        favoritesContainer.appendChild(favoriteItem);
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function viewFavorite(id) {
    searchFoursquareById(id);
}

function removeFavorite(id, name) {
    let favorites = JSON.parse(localStorage.getItem('cafeFinderFavorites')) || [];
    favorites = favorites.filter(fav => fav.id !== id);
    localStorage.setItem('cafeFinderFavorites', JSON.stringify(favorites));
    showNotification(`"${name}" dihapus dari favorit`, "info");
    loadFavorites();
    updateFavoriteIcons();
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI/180);
}

function clearResults() {
    window.markersLayer.clearLayers();
    if (window.searchCircle) {
        window.map.removeLayer(window.searchCircle);
        window.searchCircle = null;
    }
    updateResultCount(0);
    const resultsContainer = document.getElementById("results-container");
    if (resultsContainer) {
        resultsContainer.innerHTML = `
            <div class="initial-message">
                <i class="fas fa-search"></i>
                <p>Cari café atau restoran untuk melihat hasilnya di sini</p>
            </div>
        `;
    }
}

function showLoading(message = 'Mencari') {
    let loadingElement = document.querySelector('.loading');
    if (!loadingElement) {
        loadingElement = document.createElement('div');
        loadingElement.className = 'loading';
        document.body.appendChild(loadingElement);
    }
    loadingElement.textContent = message;
    loadingElement.style.display = 'block';
}

function hideLoading() {
    const loadingElement = document.querySelector('.loading');
    if (loadingElement) {
        loadingElement.style.display = 'none';
    }
}

function showNotification(message, type = 'info') {
    let notifContainer = document.querySelector('.notification-container');
    if (!notifContainer) {
        notifContainer = document.createElement('div');
        notifContainer.className = 'notification-container';
        document.body.appendChild(notifContainer);
    }
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    let icon = '';
    switch(type) {
        case 'success': icon = '<i class="fas fa-check-circle"></i>'; break;
        case 'error': icon = '<i class="fas fa-exclamation-circle"></i>'; break;
        case 'warning': icon = '<i class="fas fa-exclamation-triangle"></i>'; break;
        default: icon = '<i class="fas fa-info-circle"></i>';
    }
    notification.innerHTML = `
        ${icon}
        <span>${message}</span>
    `;
    notifContainer.appendChild(notification);
    setTimeout(() => {
        notification.classList.add('hide');
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

const style = document.createElement('style');
style.innerHTML = `
    @keyframes pulse {
        0% {
            transform: scale(0.5);
            opacity: 1;
        }
        100% {
            transform: scale(1.5);
            opacity: 0;
        }
    }
    .marker-cluster-custom {
        background: #FF8C00;
        border-radius: 50%;
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
    }
`;
document.head.appendChild(style);

document.addEventListener('DOMContentLoaded', function() {
    console.log('Checking for history parameters');
    const urlParams = new URLSearchParams(window.location.search);
    const viewType = urlParams.get('view');
    if (viewType === 'place') {
        const id = urlParams.get('id');
        const lat = parseFloat(urlParams.get('lat'));
        const lon = parseFloat(urlParams.get('lon'));
        const nameEncoded = urlParams.get('name');
        const name = nameEncoded ? decodeURIComponent(nameEncoded) : 'Lokasi';
        console.log(`Loading location from history: ${name} (${lat}, ${lon})`);
        const waitForMap = setInterval(function() {
            if (window.map) {
                clearInterval(waitForMap);
                window.map.setView([lat, lon], 17);
                if (typeof searchFoursquareById === 'function') {
                    try {
                        searchFoursquareById(id);
                        showNotification(`Menampilkan lokasi dari riwayat: ${name}`, 'success');
                    } catch (error) {
                        console.error('Error loading location details:', error);
                        addSimpleMarker(lat, lon, name);
                    }
                } else {
                    console.warn('searchFoursquareById function not available');
                    addSimpleMarker(lat, lon, name);
                }
            }
        }, 500);
    }
});

function addSimpleMarker(lat, lon, name) {
    if (window.map && window.markersLayer) {
        window.markersLayer.clearLayers();
        const marker = L.marker([lat, lon]).addTo(window.markersLayer);
        marker.bindPopup(`<div class="popup-content"><h3>${name}</h3></div>`).openPopup();
        showNotification(`Menampilkan lokasi: ${name}`, 'info');
    } else {
        console.error('Map or markers layer not initialized');
    }
}

function addToHistory(place) {
    let history = JSON.parse(localStorage.getItem('cafeFinderHistory')) || [];
    const existingIndex = history.findIndex(item => item.id === place.id);
    if (existingIndex >= 0) {
        history.splice(existingIndex, 1);
    }
    history.unshift({
        id: place.id,
        name: place.name,
        address: place.address || '',
        categories: place.categories || '',
        photo: place.photo || '',
        lat: place.lat,
        lon: place.lon,
        viewedAt: new Date().toISOString()
    });
    if (history.length > 50) {
        history = history.slice(0, 50);
    }
    localStorage.setItem('cafeFinderHistory', JSON.stringify(history));
    console.log(`Added "${place.name}" to history`);
}

let lastScrollTop = 0;
const header = document.querySelector('header');
window.addEventListener('scroll', function() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    if (scrollTop > lastScrollTop) {
        header.style.top = '-100px';
    } else {
        header.style.top = '0';
    }
    lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
}, false);

function scrollReveal() {
    const revealElements = document.querySelectorAll('.scroll-reveal');
    const windowHeight = window.innerHeight;
    const revealPoint = 100;
    revealElements.forEach(el => {
        const elementTop = el.getBoundingClientRect().top;
        if (elementTop < windowHeight - revealPoint) {
            el.classList.add('visible');
        } else {
            el.classList.remove('visible');
        }
    });
}

window.addEventListener('scroll', scrollReveal);
window.addEventListener('load', scrollReveal);

function handleUrlParameters() {
    // Handle additional URL parameters if needed
}