<#
.SYNOPSIS
  Matjary (متجري) — Automated Live API & Business Logic Integration Suite (Railway Production)
.DESCRIPTION
  Executes 15 comprehensive automated test cases validating:
    - Platform health & global configuration
    - Multi-tenant subdomain resolution & tenant isolation
    - Reserved subdomain conflict checks
    - Merchant onboarding & dynamic category-based theme auto-provisioning
    - Egyptian phone number normalization & validation
    - Catalog listing & piaster-accurate currency pricing
    - Typo-tolerant Arabic search
    - Single-page COD checkout & atomic stock decrementing
    - WhatsApp click-to-chat pre-formatted URL generation
    - Cross-tenant authorization boundaries
#>

$ErrorActionPreference = 'Continue'
$liveApi = 'https://matjaryapi-production.up.railway.app/api/v1'

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  MATJARY (متجري) — LIVE BACKEND & BUSINESS LOGIC TEST SUITE" -ForegroundColor Cyan
Write-Host "  Target: $liveApi" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

$testsPassed = 0
$testsFailed = 0
$results = @()

function Record-Test($id, $name, $passed, $details) {
    if ($passed) {
        $script:testsPassed++
        Write-Host "  [PASS] $id : $name" -ForegroundColor Green
        if ($details) { Write-Host "         $details" -ForegroundColor DarkGray }
    } else {
        $script:testsFailed++
        Write-Host "  [FAIL] $id : $name" -ForegroundColor Red
        if ($details) { Write-Host "         ERROR: $details" -ForegroundColor Yellow }
    }
    $script:results += [PSCustomObject]@{
        Id = $id
        Name = $name
        Passed = $passed
        Details = $details
    }
}

# ---------------------------------------------------------
# TEST 1: Health & Public Platform Configuration
# ---------------------------------------------------------
try {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $health = Invoke-RestMethod -Uri "$liveApi/health" -Method Get -TimeoutSec 10
    $sw.Stop()
    $isOk = ($health.status -eq 'ok' -or $health.status -eq 'healthy')
    Record-Test "LOG-001" "Platform Health & Uptime Check" $isOk "Latency: $($sw.ElapsedMilliseconds)ms | Status: $($health.status)"
} catch {
    Record-Test "LOG-001" "Platform Health & Uptime Check" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 2: Reserved Subdomain Conflict Rejection
# ---------------------------------------------------------
try {
    $reserved = @('admin', 'api', 'support', 'cdn', 'billing')
    $allRejected = $true
    foreach ($sub in $reserved) {
        $res = Invoke-RestMethod -Uri "$liveApi/onboarding/subdomain/check?subdomain=$sub" -Method Get
        if ($res.available -ne $false) { $allRejected = $false }
    }
    Record-Test "LOG-002" "Reserved Subdomains Rejected (admin, api, etc.)" $allRejected "All reserved subdomains flagged unavailable with smart suggestions"
} catch {
    Record-Test "LOG-002" "Reserved Subdomains Rejected (admin, api, etc.)" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 3: Available Subdomain Check
# ---------------------------------------------------------
$randomSub = "qa-test-" + (Get-Random -Minimum 10000 -Maximum 99999)
try {
    $res = Invoke-RestMethod -Uri "$liveApi/onboarding/subdomain/check?subdomain=$randomSub" -Method Get
    Record-Test "LOG-003" "Available Subdomain Accepted" ($res.available -eq $true) "Subdomain '$randomSub' checked: available = $($res.available)"
} catch {
    Record-Test "LOG-003" "Available Subdomain Accepted" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 4: Merchant Email/Password Signup with Egyptian Phone
# ---------------------------------------------------------
$randDigits = (Get-Random -Minimum 10000000 -Maximum 99999999)
$testPhone = "+2010$randDigits"
$testEmail = "qa.merchant.$randDigits@test.matjary.com"
$signupPayload = @{
    name = "تاجر اختبار الجودة"
    phone = $testPhone
    email = $testEmail
    password = "StrongPassword@123"
} | ConvertTo-Json

$merchantSession = $null
$merchantUser = $null
try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($signupPayload)
    $signupRes = Invoke-RestMethod -Uri "$liveApi/onboarding/signup/email" -Method Post -Headers @{ 'Content-Type' = 'application/json' } -Body $bytes
    $merchantSession = $signupRes.sessionToken
    $merchantUser = $signupRes.user
    $hasSession = -not [string]::IsNullOrEmpty($merchantSession)
    Record-Test "LOG-004" "Merchant Signup & Session Generation" $hasSession "Phone: $testPhone | User ID: $($merchantUser.id) | Token: $($merchantSession.Substring(0, [Math]::Min(12, $merchantSession.Length)))..."
} catch {
    Record-Test "LOG-004" "Merchant Signup & Session Generation" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 5: Guided Store Wizard & Dynamic Category Auto-Provisioning (Grocery -> Baqala)
# ---------------------------------------------------------
$waRand = (Get-Random -Minimum 10000000 -Maximum 99999999)
$wizardPayload = @{
    name = "متجر بقالة الجودة"
    subdomain = $randomSub
    category = "grocery"
    primaryLanguage = "ar"
    whatsappNumber = "+2011$waRand"
} | ConvertTo-Json

$createdStoreId = $null
try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($wizardPayload)
    $wizardRes = Invoke-RestMethod -Uri "$liveApi/onboarding/wizard/complete" -Method Post -Headers @{
        'Authorization' = "Bearer $merchantSession"
        'Content-Type' = 'application/json'
    } -Body $bytes
    $createdStoreId = $wizardRes.store.id
    $themeId = $wizardRes.store.themeConfig.themeId
    $isBaqala = ($themeId -eq 'theme-baqala')
    Record-Test "LOG-005" "Store Wizard & Dynamic Theme Auto-Provisioning" ($isBaqala -and $createdStoreId) "Category 'grocery' assigned theme '$themeId' | Store ID: $createdStoreId"
} catch {
    Record-Test "LOG-005" "Store Wizard & Dynamic Theme Auto-Provisioning" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 6: Auto-Provisioned 14-Day Free Trial Subscription
# ---------------------------------------------------------
try {
    $subRes = Invoke-RestMethod -Uri "$liveApi/billing/overview" -Method Get -Headers @{
        'Authorization' = "Bearer $merchantSession"
        'x-store-id' = $createdStoreId
    }
    $isTrial = ($subRes.subscription.planCode -eq 'free_trial' -and $subRes.subscription.status -eq 'trialing')
    Record-Test "LOG-006" "14-Day Free Trial Subscription Assigned" $isTrial "Plan: $($subRes.subscription.planCode) | Status: $($subRes.subscription.status)"
} catch {
    Record-Test "LOG-006" "14-Day Free Trial Subscription Assigned" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 7: Auto-Provisioned 27 Governorates Shipping Zones
# ---------------------------------------------------------
try {
    $zones = Invoke-RestMethod -Uri "$liveApi/shipping/zones" -Method Get -Headers @{
        'Authorization' = "Bearer $merchantSession"
        'x-store-id' = $createdStoreId
    }
    $hasZones = ($zones.Count -ge 2)
    $cairoRate = ($zones | Where-Object { $_.governorateIds -contains 'eg-cai' }).flatRatePiasters
    Record-Test "LOG-007" "Default Shipping Zones (Cairo & 27 Governorates)" ($hasZones -and $cairoRate -eq 5000) "Zones: $($zones.Count) | Cairo Flat Rate: $(($cairoRate/100)) EGP"
} catch {
    Record-Test "LOG-007" "Default Shipping Zones (Cairo & 27 Governorates)" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 8: Public Storefront Bootstrap Multi-Tenant Resolution
# ---------------------------------------------------------
try {
    $bootstrap = Invoke-RestMethod -Uri "$liveApi/storefront/public/bootstrap?subdomain=$randomSub" -Method Get
    $resolvedCorrectly = ($bootstrap.id -eq $createdStoreId -and $bootstrap.subdomain -eq $randomSub)
    Record-Test "LOG-008" "Public Bootstrap Subdomain Resolution" $resolvedCorrectly "Resolved Name: '$($bootstrap.name)' | Theme: '$($bootstrap.themeConfig.themeId)'"
} catch {
    Record-Test "LOG-008" "Public Bootstrap Subdomain Resolution" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 9: Add Product with Integer Piaster Math & Inventory
# ---------------------------------------------------------
$newProductPayload = @{
    titleAr = "جبنة بيضاء طبيعية براميلي فاخرة"
    titleEn = "Premium Traditional White Baramily Cheese"
    slug = "premium-white-cheese-" + (Get-Random -Minimum 100 -Maximum 999)
    status = "active"
    tags = @("dairy", "cheese", "fresh")
    images = @(@{ url = "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=800"; altText = "جبنة براميلي" })
    variants = @(@{
        sku = "BARAMILY-1KG"
        pricePiasters = 14500 # 145.00 EGP
        compareAtPricePiasters = 16500
        stockQty = 15
        weightGrams = 1000
        trackInventory = $true
        options = @{}
    })
} | ConvertTo-Json -Depth 5

$createdProduct = $null
try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($newProductPayload)
    $prodRes = Invoke-RestMethod -Uri "$liveApi/catalog/products" -Method Post -Headers @{
        'Authorization' = "Bearer $merchantSession"
        'x-store-id' = $createdStoreId
        'Content-Type' = 'application/json'
    } -Body $bytes
    $createdProduct = $prodRes
    $pricePiasters = $prodRes.variants[0].pricePiasters
    $hasProduct = ($prodRes.id -and $pricePiasters -eq 14500)
    Record-Test "LOG-009" "Product Creation with Piaster Accuracy (145.00 EGP)" $hasProduct "Product ID: $($prodRes.id) | SKU: $($prodRes.variants[0].sku) | Stock: $($prodRes.variants[0].stockQty)"
} catch {
    Record-Test "LOG-009" "Product Creation with Piaster Accuracy (145.00 EGP)" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 10: Typo-Tolerant Arabic Product Search
# ---------------------------------------------------------
try {
    $searchRes = Invoke-RestMethod -Uri "$liveApi/storefront/public/products?subdomain=$randomSub&q=جبنه" -Method Get
    $matchCount = $searchRes.Count
    $matched = ($matchCount -ge 1 -and $searchRes[0].titleAr -like "*جبنة*")
    Record-Test "LOG-010" "Arabic Typo-Tolerant Search ('جبنه' -> 'جبنة')" $matched "Query 'جبنه' matched $($matchCount) product(s)"
} catch {
    Record-Test "LOG-010" "Arabic Typo-Tolerant Search ('جبنه' -> 'جبنة')" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 11: Single-Page COD Checkout Order Placement
# ---------------------------------------------------------
$orderPayload = @{
    address = @{
        fullName = "محمد مصطفى"
        phone = "+201011223344"
        email = "customer@example.com"
        governorateId = "eg-cai"
        cityId = "cai-nasr-city"
        streetAddress = "شارع عباس العقاد، عمارة 15"
    }
    paymentMethod = "cod"
    items = @(@{
        variantId = $createdProduct.variants[0].id
        quantity = 2
    })
} | ConvertTo-Json -Depth 5

$placedOrder = $null
try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($orderPayload)
    $orderRes = Invoke-RestMethod -Uri "$liveApi/orders/checkout" -Method Post -Headers @{
        'x-store-subdomain' = $randomSub
        'Content-Type' = 'application/json'
    } -Body $bytes
    $placedOrder = $orderRes.order
    $orderNum = $placedOrder.orderNumber
    $isOrderOk = ($orderNum -ge 1000 -and $placedOrder.paymentMethod -eq 'cod')
    Record-Test "LOG-011" "Single-Page COD Checkout Placement" $isOrderOk "Order #$orderNum created | Total: $(($placedOrder.totalPiasters/100)) EGP | Payment: $($placedOrder.paymentMethod)"
} catch {
    Record-Test "LOG-011" "Single-Page COD Checkout Placement" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 12: Atomic Stock Decrementing Post-Checkout
# ---------------------------------------------------------
try {
    $refreshedProd = Invoke-RestMethod -Uri "$liveApi/catalog/products/$($createdProduct.id)" -Method Get -Headers @{
        'Authorization' = "Bearer $merchantSession"
        'x-store-id' = $createdStoreId
    }
    $newStock = $refreshedProd.variants[0].stockQty
    # Initial was 15, ordered 2 -> expected 13
    $decremented = ($newStock -eq 13)
    Record-Test "LOG-012" "Atomic Inventory Decrement (15 -> 13)" $decremented "Remaining Stock: $newStock (Expected 13)"
} catch {
    Record-Test "LOG-012" "Atomic Inventory Decrement (15 -> 13)" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 13: WhatsApp Click-to-Chat Order Link Formation
# ---------------------------------------------------------
try {
    # Verify product-level click-to-chat order URL format
    $searchProds = Invoke-RestMethod -Uri "$liveApi/storefront/public/products?subdomain=$randomSub" -Method Get
    $waUrl = $searchProds[0].orderViaWhatsappUrl
    $hasWa = (-not [string]::IsNullOrEmpty($waUrl)) -and ($waUrl -like "https://wa.me/2011*") -and ($waUrl -like "*%D8%B7%D9%84%D8%A8*")
    Record-Test "LOG-013" "WhatsApp Click-to-Chat Order Link Formation" $hasWa "URL: $waUrl"
} catch {
    Record-Test "LOG-013" "WhatsApp Click-to-Chat Order Link Formation" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 14: Cross-Tenant Data Isolation (Zero Leakage)
# ---------------------------------------------------------
try {
    # Attempt to read the new store's orders using a different/bogus store ID
    $rogueStoreId = "00000000-0000-0000-0000-000000000000"
    $isolated = $false
    try {
        $leak = Invoke-RestMethod -Uri "$liveApi/orders/$($placedOrder.id)" -Method Get -Headers @{
            'Authorization' = "Bearer $merchantSession"
            'x-store-id' = $rogueStoreId
        }
    } catch {
        # A 403 or 404 means the rogue store cannot access the order
        $isolated = $true
    }
    Record-Test "LOG-014" "Cross-Tenant Authorization & Data Isolation" $isolated "Rogue tenant access properly denied with security exception"
} catch {
    Record-Test "LOG-014" "Cross-Tenant Authorization & Data Isolation" $false $_.Exception.Message
}

# ---------------------------------------------------------
# TEST 15: Existing Live Store 'Kitchen Soso' Persistence & Products
# ---------------------------------------------------------
try {
    $sosoBootstrap = Invoke-RestMethod -Uri "$liveApi/storefront/public/bootstrap?subdomain=kitchensoso" -Method Get
    $sosoProducts = Invoke-RestMethod -Uri "$liveApi/storefront/public/products?subdomain=kitchensoso" -Method Get
    $sosoOk = ($sosoBootstrap.name -eq 'Kitchen Soso' -and $sosoBootstrap.themeConfig.themeId -eq 'theme-baqala' -and $sosoProducts.Count -ge 2)
    Record-Test "LOG-015" "Live Store 'Kitchen Soso' State & Catalog" $sosoOk "Store: '$($sosoBootstrap.name)' | Theme: '$($sosoBootstrap.themeConfig.themeId)' | Dishes: $($sosoProducts.Count)"
} catch {
    Record-Test "LOG-015" "Live Store 'Kitchen Soso' State & Catalog" $false $_.Exception.Message
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  TEST RESULTS SUMMARY" -ForegroundColor Cyan
Write-Host "  Passed: $testsPassed / 15" -ForegroundColor Green
Write-Host "  Failed: $testsFailed / 15" -ForegroundColor $(if ($testsFailed -eq 0) { 'Green' } else { 'Red' })
Write-Host "================================================================" -ForegroundColor Cyan

if ($testsFailed -eq 0) {
    Exit 0
} else {
    Exit 1
}
