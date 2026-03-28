// =====================================================
// إعدادات Supabase - ضع الرابط والمفتاح هنا
// =====================================================

const SUPABASE_URL = 'https://ksvvkgmmujlyxuudsdxx.supabase.co';     // ضع رابط Supabase هنا
const SUPABASE_ANON_KEY = 'sb_publishable_xQRRa3FEJKGs_CZOI8qUjg_8H-P0q7R'; // ضع المفتاح هنا

// لا تغير أي شيء بعد هذا السطر
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);