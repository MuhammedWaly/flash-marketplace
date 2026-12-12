namespace Multi_Vendor_Marketplace.Application.Common.Options
{
    public class PlatformOptions
    {
        public const string SectionName = "Platform";

        public decimal DefaultCommissionRate { get; set; } = 15.0m;
        public decimal DefaultShippingFee { get; set; } = 25.00m;
        public string DefaultCurrency { get; set; } = "egp";
    }
}
