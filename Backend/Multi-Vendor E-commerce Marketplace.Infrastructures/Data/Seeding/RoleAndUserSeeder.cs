namespace Multi_Vendor_Marketplace.Infrastructures.Data
{
    public static partial class MarketplaceDataSeeder
    {
        private static (string Email, string First, string Last, string Phone, double Lat, double Lng, string Addr)[] GetCustomerSeedConfigs()
        {
            return new[]
            {
                (Email: "ahmed@marketplace.com",   First: "أحمد",  Last: "محمد",    Phone: "01111111111", Lat: 30.0384, Lng: 31.2115, Addr: "شارع التحرير، الدقي، الجيزة"),
                (Email: "sara@marketplace.com",    First: "سارة",  Last: "علي",     Phone: "01122222222", Lat: 29.9602, Lng: 31.2569, Addr: "شارع 9، المعادي، القاهرة"),
                (Email: "mohamed@marketplace.com", First: "محمد",  Last: "إبراهيم", Phone: "01133333333", Lat: 30.0561, Lng: 31.3457, Addr: "شارع عباس العقاد، مدينة نصر، القاهرة"),
                (Email: "mahmoud@marketplace.com", First: "محمود", Last: "حسن",     Phone: "01144444444", Lat: 30.0626, Lng: 31.2201, Addr: "شارع 26 يوليو، الزمالك، القاهرة"),
                (Email: "nour@marketplace.com",    First: "نور",   Last: "الدين",   Phone: "01155555555", Lat: 30.0166, Lng: 31.4284, Addr: "شارع التسعين الجنوبي، التجمع الخامس، القاهرة"),
                (Email: "omar@marketplace.com",    First: "عمر",   Last: "طارق",    Phone: "01166666666", Lat: 30.0550, Lng: 31.2000, Addr: "شارع جامعة الدول العربية، المهندسين، الجيزة"),
                (Email: "salma@marketplace.com",   First: "سلمى",  Last: "عادل",    Phone: "01177777777", Lat: 30.0911, Lng: 31.3255, Addr: "شارع الأهرام، الكوربة، مصر الجديدة، القاهرة"),
                (Email: "youssef@marketplace.com", First: "يوسف",  Last: "الشريف", Phone: "01188888888", Lat: 30.0461, Lng: 30.9850, Addr: "المحور المركزي، الشيخ زايد، الجيزة"),
            };
        }
    }
}
