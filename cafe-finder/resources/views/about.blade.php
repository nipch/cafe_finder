<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Tentang CafeFinder - Platform pencarian cafe dan restoran terdekat">
    <title>About - CafeFinder</title>
    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.3/css/all.min.css">
    <!-- Google Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <!-- Custom CSS -->
    <link rel="stylesheet" href="{{ asset('css/home.css') }}">
    <!-- Favicon -->
    <link rel="icon" href="https://img.icons8.com/color/48/000000/cafe.png" type="image/png">
</head>
<body>
    <div class="background-overlay"></div>

    <header>
        <div class="logo">
            <a href="/" style="color: white; text-decoration: none;">
                <i class="fas fa-mug-hot"></i> CafeFinder
            </a>
        </div>
        <nav>
            <ul>
                <li><a href="/">HOME</a></li>
                <li><a href="/favourites">FAVORITE</a></li>
                <li><a href="/history">HISTORY</a></li>
            </ul>
        </nav>
        <div class="menu-toggle">
            <i class="fas fa-bars"></i>
        </div>
    </header>

    <main>
        <section class="hero-section scroll-reveal">
            <div class="hero-content">
                <h1>Tentang CafeFinder</h1>
                <p>CafeFinder adalah platform untuk membantu Anda menemukan café, restoran, dan tempat nongkrong terbaik di sekitar Anda.</p>
            </div>
        </section>

        <section class="about-section scroll-reveal">
            <div class="about-container">
                <div class="about-content">
                    <h2>Visi Kami</h2>
                    <p>
                        Menjadi platform pencarian tempat makan terbaik yang cepat, mudah, dan terpercaya untuk semua orang.
                    </p>

                    <h2>Misi Kami</h2>
                    <p>
                        Membantu pengguna menemukan tempat terbaik untuk makan, minum, dan bersantai dengan mengandalkan data real-time dan lokasi pengguna.
                    </p>

                    <h2>Kontak Kami</h2>
                    <p>
                        Jika Anda memiliki pertanyaan atau saran, jangan ragu untuk menghubungi kami melalui email: <a href="mailto:support@cafefinder.com">support@cafefinder.com</a>
                    </p>
                </div>
            </div>
        </section>
    </main>

    <footer>
        <div class="footer-content">
            <div class="footer-logo">
                <i class="fas fa-mug-hot"></i> CafeFinder
            </div>
            <div class="footer-links">
                <ul>
                    <li><a href="/about">About</a></li>
                    <li><a href="/privacy">Privacy Policy</a></li>
                    <li><a href="#">Contact</a></li>
                </ul>
            </div>
        </div>
        <div class="footer-bottom">
            <p>&copy; 2025 CafeFinder. All rights reserved.</p>
        </div>
    </footer>

    <div class="notification-container"></div>
    <div class="loading">Loading</div>
    <script src="{{ asset('js/misc.js') }}"></script>

</body>
</html>
