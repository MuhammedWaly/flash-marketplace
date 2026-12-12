using System;

namespace Multi_Vendor_Marketplace.Contracts.Admin
{
    public record RejectMerchantRequest(string? Reason);

    public record UpdateCommissionRequest(decimal CommissionRate);

    public record RecordPayoutRequest(
        Guid MerchantId,
        decimal Amount,
        string Method,
        string? ReferenceNumber = null,
        string? Notes = null
    );
}
