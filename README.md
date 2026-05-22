# THE LINKS • VIP KTV

Premium Karaoke App untuk THE LINKS VIP KTV Batam.

## Deploy ke Railway (Percuma)

1. Upload semua fail ini ke GitHub repository
2. Pergi ke [railway.app](https://railway.app) → Login dengan GitHub
3. **New Project** → **Deploy from GitHub repo** → pilih repo ini
4. Pergi ke tab **Variables**, tambah:
   ```
   YOUTUBE_API_KEY = AIzaSy...key-anda...
   ```
5. Railway akan deploy automatik — dapat URL seperti `https://your-app.railway.app`

## Tukar API Key

Buka `/settings` dalam app untuk tukar API key YouTube tanpa perlu redeploy.

## Jalankan Lokal

```bash
node server.js
```

Buka: http://localhost:3000

## Halaman

| URL | Fungsi |
|-----|--------|
| `/` | App KTV utama |
| `/remote` | Kawalan jauh |
| `/settings` | Tetapan API key |
