// ==========================================
// CONFIGURACIÓN DE SUPABASE - SAM SPORTS
// ==========================================
window.SUPABASE_URL = 'https://ctnpujtclfenuvapwzeb.supabase.co';
window.SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0bnB1anRjbGZlbnV2YXB3emViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2Nzg0ODAsImV4cCI6MjExNDI1NDQ4MH0.a361eCkY9XTBYwCEk04NG4t3bPx72aX3U9zY2L0OG4U';

// Inicializar cliente de Supabase
window.db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);

// ==========================================
// DATOS DE LA TIENDA
// ==========================================
window.TIENDA_CONFIG = {
    nombre: 'SAM SPORTS',
    whatsapp: '584245861604',
    whatsappPeru: '51921602317',
    whatsappTextoVzla: '+58 424-5861604',
    whatsappTextoPeru: '+51 921 602 317',
    instagram: 'https://www.instagram.com/samsportsve?jplx=MXNzYzg4OGZsaXBkNQ==',
    instagramUser: '@samsportsve',
    bucketImagenes: 'camisas'
};