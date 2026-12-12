
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# 1. نسخ ملفات الـ .csproj فقط أولاً حتى يحتفظ Docker بنسخة مخبأة (Cache) من حزم NuGet
COPY ["Multi-Vendor Marketplace.Domain/Multi-Vendor Marketplace.Domain.csproj", "Multi-Vendor Marketplace.Domain/"]
COPY ["Multi-Vendor Marketplace.Contracts/Multi-Vendor Marketplace.Contracts.csproj", "Multi-Vendor Marketplace.Contracts/"]
COPY ["Multi-Vendor Marketplace.Application/Multi-Vendor Marketplace.Application.csproj", "Multi-Vendor Marketplace.Application/"]
COPY ["Multi-Vendor E-commerce Marketplace.Infrastructures/Multi-Vendor Marketplace.Infrastructures.csproj", "Multi-Vendor E-commerce Marketplace.Infrastructures/"]
COPY ["Multi-Vendor Marketplace.Api/Multi-Vendor Marketplace.Api.csproj", "Multi-Vendor Marketplace.Api/"]

# 2. تحميل الحزم (لن يعيد Docker تنفيذ هذه الخطوة أبداً طالما لم تضف مكتبة جديدة)
RUN dotnet restore "Multi-Vendor Marketplace.Api/Multi-Vendor Marketplace.Api.csproj"

# 3. نسخ باقي ملفات الكود المصدري ونشر النسخة النهائية بدون ملف تشغيلي زائد (UseAppHost=false)
COPY . .
RUN dotnet publish "Multi-Vendor Marketplace.Api/Multi-Vendor Marketplace.Api.csproj" \
    -c Release \
    -o /app/publish \
    --no-restore \
    /p:UseAppHost=false

# ==========================================
# المرحلة الثانية: بيئة التشغيل المؤمّنة للإنتاج (Production Runtime)
# ==========================================
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# تثبيت أداة curl الخفيفة فقط لتمكين Docker من فحص مسار /health دورياً ثم مسح الملفات المؤقتة
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# نسخ مخرجات البناء من المرحلة الأولى
COPY --from=build /app/publish .

# إنشاء مجلدات السجلات والصور المرفوعة ومنح ملكيتها للمستخدم المحدود ($APP_UID) بدلاً من root
RUN mkdir -p /app/Logs /app/wwwroot/uploads/dishes \
    && chown -R $APP_UID:$APP_UID /app

# تفعيل التشغيل بمستخدم محدود الصلاحيات (Non-Root User) لحماية النظام من الاختراقات
USER $APP_UID

EXPOSE 8080

ENTRYPOINT ["dotnet", "Multi-Vendor Marketplace.Api.dll"]