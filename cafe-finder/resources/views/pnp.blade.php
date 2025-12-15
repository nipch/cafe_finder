<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Kebijakan Privasi CafeFinder">
    <title>Privacy Policy - CafeFinder</title>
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
                <h1>Kebijakan Privasi</h1>
                <p>Pelajari bagaimana kami mengumpulkan, menggunakan, dan melindungi data Anda di CafeFinder.</p>
            </div>
        </section>

        <section class="about-section scroll-reveal">
            <div class="about-container">
                <div class="about-content">
                    <h2>1. Informasi yang Kami Kumpulkan</h2>
                    <p>
                        Kami dapat tidak mengumpulkan informasi pribadi seperti nama, alamat email, kecuali data lokasi dalam menggunakan layanan CafeFinder.
                    </p>

                    <h2>2. Penggunaan Informasi</h2>
                    <p>
                        Informasi yang kami kumpulkan digunakan untuk menyediakan layanan pencarian tempat, meningkatkan kualitas aplikasi, memberikan rekomendasi.
                    </p>

                    <h2>3. Perlindungan Data</h2>
                    <p>
                        Kami berkomitmen untuk melindungi data Anda dengan menerapkan langkah-langkah keamanan yang wajar untuk mencegah akses, pengungkapan, atau perubahan tanpa izin.
                    </p>

                    <h2>4. Pihak Ketiga</h2>
                    <p>
                        Kami tidak menjual, memperdagangkan, atau mentransfer data pribadi Anda ke pihak ketiga tanpa persetujuan Anda, kecuali untuk menyediakan layanan yang diminta.
                    </p>

                    <h2>5. Perubahan Kebijakan</h2>
                    <p>
                        Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Setiap perubahan akan diumumkan melalui aplikasi atau website kami.
                    </p>

                    <h2>6. Kontak Kami</h2>
                    <p>
                        Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini, silakan hubungi kami di: <a href="mailto:support@cafefinder.com">support@cafefinder.com</a>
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
