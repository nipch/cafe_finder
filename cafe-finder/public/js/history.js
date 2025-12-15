// Global variables
let historyData = [];

// Initialize when DOM is fully loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('History page: DOM fully loaded');
    
    // Load history items
    loadHistoryItems();
    
    // Set up event listeners
    setupEventListeners();
    
    // Set up mobile menu toggle
    setupMobileMenuToggle();
    
    // Add window resize handler
    window.addEventListener('resize', function() {
        // Invalidate map size if map exists
        if (window.map) {
            window.map.invalidateSize();
        }
    });
    
    // Handle URL parameters
    handleUrlParameters();
});

// Set up mobile menu toggle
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
    
    // Close menu when clicking outside
    document.addEventListener('click', function(event) {
        const nav = document.querySelector('nav');
        const menuToggle = document.querySelector('.menu-toggle');
        if (nav && menuToggle && !nav.contains(event.target) && !menuToggle.contains(event.target) && nav.classList.contains('active')) {
            nav.classList.remove('active');
            menuToggle.classList.remove('active');
        }
    });
    
    // For mobile: make dropdowns work with tap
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

// Set up event listeners
function setupEventListeners() {
    // Clear history button
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', function() {
            clearHistory();
        });
    }
    
    // Add event listeners for view toggle
    const viewButtons = document.querySelectorAll('.view-btn');
    const historyList = document.getElementById('history-list');

    if (viewButtons.length > 0 && historyList) {
        viewButtons.forEach(button => {
            button.addEventListener('click', function() {
                viewButtons.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                const viewType = this.getAttribute('data-view');
                historyList.className = `results-container ${viewType}-view`;
            });
        });
    }
}

// Get saved coordinates from localStorage
function getSavedCoordinates() {
    try {
        const data = localStorage.getItem('cafeFinderUserCoordinates');
        if (!data) return null;
        const locationData = JSON.parse(data);
        if (Date.now() - locationData.timestamp > 30 * 60 * 1000) {
            console.log("Saved coordinates are too old, ignoring");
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

// Load history items from localStorage
function loadHistoryItems() {
    try {
        historyData = JSON.parse(localStorage.getItem('cafeFinderHistory')) || [];
        updateHistoryCounter();
        
        const historyList = document.getElementById('history-list');
        if (!historyList) {
            console.error("History list container not found");
            showNotification("History list not found", "error");
            return;
        }
        
        if (historyData.length === 0) {
            historyList.innerHTML = `
                <div class="initial-message">
                    <i class="fas fa-history"></i>
                    <p>Belum ada riwayat pencarian</p>
                    <p>Tempat yang Anda lihat detailnya akan muncul di sini</p>
                    <a href="home.html" class="directions-btn" style="margin-top: 15px; display: inline-flex;">
                        <i class="fas fa-home"></i> Kembali ke Halaman Utama
                    </a>
                </div>
            `;
            return;
        }
        
        historyList.innerHTML = '';
        const groupedByDay = groupHistoryByDay(historyData);
        
        Object.keys(groupedByDay).sort().reverse().forEach(day => {
            const dayHeader = document.createElement('div');
            dayHeader.className = 'time-group';
            dayHeader.innerHTML = `<i class="fas fa-calendar-day"></i> ${formatDayHeader(day)}`;
            historyList.appendChild(dayHeader);
            
            const dayItems = groupedByDay[day].sort((a, b) => 
                new Date(b.viewedAt) - new Date(a.viewedAt)
            );
            
            dayItems.forEach((item, index) => {
                addHistoryItemToDOM(item, index, historyList);
            });
        });
    } catch (error) {
        console.error("Error loading history items:", error);
        showNotification("Gagal memuat riwayat pencarian", "error");
    }
}

// Group history by day
function groupHistoryByDay(historyItems) {
    const grouped = {};
    
    historyItems.forEach(item => {
        const date = new Date(item.viewedAt);
        const day = date.toISOString().split('T')[0];
        
        if (!grouped[day]) {
            grouped[day] = [];
        }
        
        grouped[day].push(item);
    });
    
    return grouped;
}

// Format day header
function formatDayHeader(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const isToday = date.toDateString() === today.toDateString();
    const isYesterday = date.toDateString() === yesterday.toDateString();
    
    if (isToday) {
        return 'Hari Ini';
    } else if (isYesterday) {
        return 'Kemarin';
    } else {
        return date.toLocaleDateString('id-ID', { 
            weekday: 'long', 
            day: 'numeric', 
            month: 'long', 
            year: 'numeric' 
        });
    }
}

// Add history item to DOM
function addHistoryItemToDOM(item, index, container) {
    try {
        const historyItem = document.createElement('div');
        historyItem.className = 'result-item';
        historyItem.style.animationDelay = `${index * 50}ms`;
        
        const photoUrl = item.photo || 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80';
        const viewTime = formatTime(item.viewedAt);
        
        historyItem.innerHTML = `
            <div class="result-image" style="background-image: url('${photoUrl}')">
                <div class="result-actions">
                    <button class="remove-btn" onclick="removeFromHistory('${item.id}')">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            <div class="result-details">
                <h3>${item.name}</h3>
                ${item.address ? `<p><i class="fas fa-map-marker-alt"></i> ${item.address}</p>` : ''}
                ${item.categories ? `<p><i class="fas fa-tags"></i> ${item.categories}</p>` : ''}
                <p class="visit-time"><i class="fas fa-clock"></i> ${viewTime}</p>
                <div class="result-footer">
                    <button class="directions-btn view-on-map-btn" data-id="${item.id}" data-lat="${item.lat}" data-lon="${item.lon}" data-name="${item.name.replace(/'/g, "\\'").replace(/"/g, '\\"')}">
                        <i class="fas fa-map"></i> Lihat di Peta
                    </button>
                </div>
            </div>
        `;
        
        // Add explicit click event listener for the view button
        const viewButton = historyItem.querySelector('.view-on-map-btn');
        if (viewButton) {
            viewButton.addEventListener('click', function() {
                const id = this.getAttribute('data-id');
                const lat = parseFloat(this.getAttribute('data-lat'));
                const lon = parseFloat(this.getAttribute('data-lon'));
                const name = this.getAttribute('data-name');
                console.log(`View on map clicked for: ${name} (${id}) at ${lat}, ${lon}`);
                viewOnMap(id, lat, lon, name);
            });
        } else {
            console.warn("View on map button not found in history item");
        }
        
        container.appendChild(historyItem);
    } catch (error) {
        console.error("Error adding history item to DOM:", error);
    }
}

// Format time function
function formatTime(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: false 
        });
    } catch (error) {
        console.error("Error formatting time:", error);
        return "Unknown time";
    }
}

// View item on Google Maps
function viewOnMap(id, lat, lon, name) {
    try {
        console.log(`Attempting to view on Google Maps: ${name} (${id}) at ${lat}, ${lon}`);
        
        // Validate coordinates
        if (isNaN(lat) || isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            console.error("Invalid coordinates:", { lat, lon });
            showNotification("Koordinat tidak valid untuk lokasi ini", "error");
            return;
        }
        
        // Get saved user coordinates
        const savedCoords = getSavedCoordinates();
        
        // Encode name for URL
        const encodedName = encodeURIComponent(name);
        
        // Build Google Maps URL
        let url;
        if (savedCoords && !isNaN(savedCoords.lat) && !isNaN(savedCoords.lng)) {
            // Include route from user location to destination
            url = `https://www.google.com/maps/dir/${savedCoords.lat},${savedCoords.lng}/${lat},${lon}/@${lat},${lon},15z?q=${encodedName}`;
        } else {
            // Show destination only
            url = `https://www.google.com/maps?q=${lat},${lon}&z=15&q=${encodedName}`;
        }
        
        console.log(`Opening Google Maps: ${url}`);
        
        // Open in new tab
        window.open(url, '_blank');
        
        showNotification(`Membuka ${name} di Google Maps`, "success");
    } catch (error) {
        console.error("Error in viewOnMap:", error);
        showNotification("Gagal membuka Google Maps", "error");
    }
}

// Remove item from history
function removeFromHistory(id) {
    try {
        let history = JSON.parse(localStorage.getItem('cafeFinderHistory')) || [];
        const itemToRemove = history.find(item => item.id === id);
        if (!itemToRemove) return;
        
        const itemName = itemToRemove.name;
        history = history.filter(item => item.id !== id);
        localStorage.setItem('cafeFinderHistory', JSON.stringify(history));
        
        showNotification(`"${itemName}" dihapus dari riwayat`, "info");
        loadHistoryItems();
    } catch (error) {
        console.error("Error removing from history:", error);
        showNotification("Gagal menghapus item dari riwayat", "error");
    }
}

// Clear all history
function clearHistory() {
    try {
        if (confirm('Yakin ingin menghapus semua riwayat?')) {
            localStorage.removeItem('cafeFinderHistory');
            showNotification('Riwayat berhasil dihapus', 'success');
            loadHistoryItems();
        }
    } catch (error) {
        console.error("Error clearing history:", error);
        showNotification("Gagal menghapus riwayat", "error");
    }
}

// Update history counter
function updateHistoryCounter() {
    try {
        const historyCount = document.getElementById('history-count');
        if (historyCount) {
            historyCount.textContent = historyData.length > 0 ? `${historyData.length} tempat dikunjungi` : 'Belum ada riwayat';
        }
    } catch (error) {
        console.error("Error updating history counter:", error);
    }
}

// Add notification system
function showNotification(message, type = 'info') {
    try {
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
    } catch (error) {
        console.error("Error showing notification:", error);
    }
}

// Function to show loading indicator
function showLoading(message = 'Loading') {
    try {
        let loadingElement = document.querySelector('.loading');
        if (!loadingElement) {
            loadingElement = document.createElement('div');
            loadingElement.className = 'loading';
            document.body.appendChild(loadingElement);
        }
        loadingElement.textContent = message;
        loadingElement.style.display = 'block';
    } catch (error) {
        console.error("Error showing loading indicator:", error);
    }
}

// Function to hide loading indicator
function hideLoading() {
    try {
        const loadingElement = document.querySelector('.loading');
        if (loadingElement) {
            loadingElement.style.display = 'none';
        }
    } catch (error) {
        console.error("Error hiding loading indicator:", error);
    }
}

// Handle URL parameters
function handleUrlParameters() {
    try {
        console.log('Checking for URL parameters');
        const urlParams = new URLSearchParams(window.location.search);
        const viewType = urlParams.get('view');
        
        if (viewType === 'place') {
            const id = urlParams.get('id');
            const lat = parseFloat(urlParams.get('lat'));
            const lon = parseFloat(urlParams.get('lon'));
            const nameEncoded = urlParams.get('name');
            const name = nameEncoded ? decodeURIComponent(nameEncoded) : 'Lokasi';
            
            console.log(`Loading location from parameters: ${name} (${lat}, ${lon})`);
            
            // Directly open Google Maps for URL parameters
            viewOnMap(id, lat, lon, name);
        }
    } catch (error) {
        console.error("Error handling URL parameters:", error);
        showNotification("Gagal memproses parameter URL", "error");
    }
}

// Add simple marker (fallback, not used in this version)
function addSimpleMarker(lat, lon, name) {
    try {
        if (window.map && window.markersLayer) {
            window.markersLayer.clearLayers();
            const marker = L.marker([lat, lon]).addTo(window.markersLayer);
            marker.bindPopup(`<div class="popup-content"><h3>${name}</h3></div>`).openPopup();
            showNotification(`Menampilkan lokasi: ${name}`, 'info');
        } else {
            console.error('Map or markers layer not initialized');
            showNotification("Gagal menampilkan peta", "error");
        }
    } catch (error) {
        console.error("Error adding simple marker:", error);
        showNotification("Gagal menambahkan marker", "error");
    }
}

// Scroll handling for header
let lastScrollTop = 0;
const header = document.querySelector('header');

window.addEventListener('scroll', function() {
    try {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        if (scrollTop > lastScrollTop) {
            header.style.top = '-100px';
        } else {
            header.style.top = '0';
        }
        lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
    } catch (error) {
        console.error("Error in scroll handler:", error);
    }
}, false);

// Scroll Reveal Effect
function scrollReveal() {
    try {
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
    } catch (error) {
        console.error("Error in scrollReveal:", error);
    }
}

window.addEventListener('scroll', scrollReveal);
window.addEventListener('load', scrollReveal);