Add-Type -AssemblyName System.Web.Extensions

$root = "C:\Users\m7924\.gemini\antigravity\scratch\uzum-clone"
$dataDir = Join-Path $root "data"
$dbPath = Join-Path $dataDir "db.json"
if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Path $dataDir | Out-Null }

$jsonSer = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$jsonSer.MaxJsonLength = 67108864

function New-RandomBytesHex([int]$len) {
    $bytes = New-Object byte[] $len
    $rng = [System.Security.Cryptography.RNGCryptoServiceProvider]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    return ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
}

function Hash-Password([string]$password, [string]$saltHex = $null) {
    if (-not $saltHex) { $saltHex = New-RandomBytesHex 16 }
    $saltBytes = New-Object byte[] ($saltHex.Length / 2)
    for ($i = 0; $i -lt $saltBytes.Length; $i++) {
        $saltBytes[$i] = [Convert]::ToByte($saltHex.Substring($i * 2, 2), 16)
    }
    $pbkdf2 = New-Object System.Security.Cryptography.Rfc2898DeriveBytes($password, $saltBytes, 50000)
    $hash = $pbkdf2.GetBytes(32)
    $pbkdf2.Dispose()
    $hashHex = ($hash | ForEach-Object { $_.ToString("x2") }) -join ""
    return "pbkdf2v1:$saltHex`:$hashHex"
}

function Verify-Password([string]$password, [string]$stored) {
    if (-not $stored -or -not $stored.StartsWith("pbkdf2v1:")) { return $false }
    $parts = $stored.Split(":")
    if ($parts.Length -ne 3) { return $false }
    $derived = Hash-Password $password $parts[1]
    if ($derived.Length -ne $stored.Length) { return $false }
    $diff = 0
    for ($i = 0; $i -lt $derived.Length; $i++) {
        $diff = $diff -bor ([int][char]$derived[$i] -bxor [int][char]$stored[$i])
    }
    return ($diff -eq 0)
}

function New-Uid {
    return ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds().ToString() + (New-RandomBytesHex 3))
}

function Get-DefaultDb {
    return @{
        users = [System.Collections.ArrayList]@()
        sessions = [System.Collections.ArrayList]@()
        sellers = [System.Collections.ArrayList]@(
            @{id="s1";name="TechWorld";desc="Официальный магазин электроники";logo="TW";banner="linear-gradient(135deg,#0F172A,#312E81)";rating=4.9;orders=15420;since="2022-03-15";subs=3240},
            @{id="s2";name="FashionHub";desc="Модная одежда и обувь";logo="FH";banner="linear-gradient(135deg,#3B0764,#701A75)";rating=4.7;orders=8930;since="2022-08-20";subs=1850},
            @{id="s3";name="BeautyZone";desc="Косметика и уход";logo="BZ";banner="linear-gradient(135deg,#4C0519,#881337)";rating=4.8;orders=5620;since="2023-01-10";subs=920},
            @{id="s4";name="HomeKing";desc="Товары для дома";logo="HK";banner="linear-gradient(135deg,#064E3B,#065F46)";rating=4.9;orders=12300;since="2021-11-05";subs=4100},
            @{id="s5";name="SportPro";desc="Спортивные товары";logo="SP";banner="linear-gradient(135deg,#1E3A8A,#1E40AF)";rating=4.6;orders=3800;since="2023-06-01";subs=650}
        )
        products = [System.Collections.ArrayList]@(
            @{id="p1";name="Samsung Galaxy S24 Ultra";cat="Электроника";subcat="Смартфоны";price=12999000;oldPrice=14500000;rating=4.9;reviews=2341;img="https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge="Хит"},
            @{id="p2";name="Apple iPhone 15 Pro Max";cat="Электроника";subcat="Смартфоны";price=17499000;oldPrice=19000000;rating=4.8;reviews=1890;img="https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge="Новинка"},
            @{id="p3";name="Sony WH-1000XM5 Наушники";cat="Электроника";subcat="Аудио";price=3499000;oldPrice=4200000;rating=4.9;reviews=987;img="https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge="Sale"},
            @{id="p4";name='MacBook Air M3 13"';cat="Электроника";subcat="Ноутбуки";price=16999000;oldPrice=18500000;rating=4.9;reviews=654;img="https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge=$null},
            @{id="p5";name="iPad Pro 12.9 M4";cat="Электроника";subcat="Планшеты";price=11200000;oldPrice=12000000;rating=4.8;reviews=432;img="https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge=$null},
            @{id="p6";name='Samsung 4K QLED 65"';cat="Электроника";subcat="Телевизоры";price=8750000;oldPrice=9999000;rating=4.7;reviews=321;img="https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge="Sale"},
            @{id="p7";name="DJI Mini 4 Pro Дрон";cat="Электроника";subcat="Дроны";price=5499000;oldPrice=5999000;rating=4.8;reviews=210;img="https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge=$null},
            @{id="p8";name="Canon EOS R50 Камера";cat="Электроника";subcat="Камеры";price=6200000;oldPrice=7100000;rating=4.7;reviews=178;img="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s1";badge=$null},
            @{id="p9";name="Мужская куртка зимняя Premium";cat="Одежда";subcat="Мужская одежда";price=890000;oldPrice=1200000;rating=4.6;reviews=543;img="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s2";badge="Sale"},
            @{id="p10";name='Женское платье "Нилуфар"';cat="Одежда";subcat="Женская одежда";price=450000;oldPrice=600000;rating=4.8;reviews=892;img="https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s2";badge="Хит"},
            @{id="p11";name="Кроссовки Nike Air Max 270";cat="Одежда";subcat="Обувь";price=1250000;oldPrice=1500000;rating=4.7;reviews=1240;img="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s2";badge=$null},
            @{id="p12";name="Детский костюм хлопок 3-4 года";cat="Одежда";subcat="Детская одежда";price=280000;oldPrice=350000;rating=4.9;reviews=376;img="https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s2";badge=$null},
            @{id="p13";name="Набор косметики Laneige";cat="Красота";subcat="Уход за кожей";price=650000;oldPrice=800000;rating=4.9;reviews=1120;img="https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s3";badge="Хит"},
            @{id="p14";name="Парфюм Chanel Chance 100ml";cat="Красота";subcat="Парфюмерия";price=2100000;oldPrice=2500000;rating=4.8;reviews=654;img="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s3";badge=$null},
            @{id="p15";name='Диван угловой "Комфорт"';cat="Дом";subcat="Мебель";price=5600000;oldPrice=6500000;rating=4.7;reviews=234;img="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s4";badge=$null},
            @{id="p16";name="Робот-пылесос Xiaomi S10+";cat="Дом";subcat="Техника для дома";price=2800000;oldPrice=3200000;rating=4.8;reviews=567;img="https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s4";badge="Новинка"},
            @{id="p17";name="Постельный набор премиум 2-сп";cat="Дом";subcat="Текстиль";price=380000;oldPrice=490000;rating=4.6;reviews=890;img="https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s4";badge=$null},
            @{id="p18";name="Кастрюля набор Tefal 7 пр.";cat="Дом";subcat="Кухонная утварь";price=920000;oldPrice=1100000;rating=4.9;reviews=432;img="https://images.unsplash.com/photo-1584990347449-a2d4c2c044c9?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s4";badge="Хит"},
            @{id="p19";name="Беговая дорожка ProSport T500";cat="Спорт";subcat="Кардио";price=4500000;oldPrice=5200000;rating=4.6;reviews=189;img="https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s5";badge=$null},
            @{id="p20";name="Гантели разборные 2×20кг";cat="Спорт";subcat="Силовой";price=750000;oldPrice=900000;rating=4.7;reviews=345;img="https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80";bg="#F1F5F9";sellerId="s5";badge="Sale"}
        )
        orders = [System.Collections.ArrayList]@()
        reviews = @{}
        loginAttempts = @{}
    }
}

function Load-Db {
    if (-not (Test-Path $dbPath)) {
        $def = Get-DefaultDb
        Save-Db $def
        return $def
    }
    $raw = [System.IO.File]::ReadAllText($dbPath, [System.Text.Encoding]::UTF8)
    $db = $jsonSer.DeserializeObject($raw)
    if (-not $db) { $db = Get-DefaultDb }
    foreach ($k in @("users","sessions","sellers","products","orders")) {
        if (-not $db.ContainsKey($k) -or $null -eq $db[$k]) {
            $db[$k] = [System.Collections.ArrayList]@()
        } elseif ($db[$k] -isnot [System.Collections.ArrayList]) {
            $al = New-Object System.Collections.ArrayList
            foreach ($item in $db[$k]) { [void]$al.Add($item) }
            $db[$k] = $al
        }
    }
    if (-not $db.ContainsKey("reviews") -or $null -eq $db["reviews"]) { $db["reviews"] = @{} }
    if (-not $db.ContainsKey("questions") -or $null -eq $db["questions"]) { $db["questions"] = @{} }
    if (-not $db.ContainsKey("loginAttempts") -or $null -eq $db["loginAttempts"]) { $db["loginAttempts"] = @{} }
    if (-not $db.ContainsKey("promos") -or $null -eq $db["promos"]) {
        $db["promos"] = [System.Collections.ArrayList]@(
            @{ code="UZUM10"; type="percent"; value=10; minOrder=0; newOnly=$false; active=$true; desc="Скидка 10% на всю корзину" },
            @{ code="SALE50"; type="fixed"; value=50000; minOrder=500000; newOnly=$false; active=$true; desc="Скидка 50 000 сум при заказе от 500 000 сум" },
            @{ code="FIRST"; type="percent"; value=15; minOrder=0; newOnly=$true; active=$true; desc="Скидка 15% для нового аккаунта" }
        )
    } elseif ($db["promos"] -isnot [System.Collections.ArrayList]) {
        $pal = New-Object System.Collections.ArrayList
        foreach ($pr in $db["promos"]) { [void]$pal.Add($pr) }
        $db["promos"] = $pal
    }
    $hasAdmin = $false
    foreach ($usr in $db.users) {
        if ($usr.role -eq "admin") {
            $hasAdmin = $true
            if (-not $usr.passHash -and $usr.passwordHash) {
                $usr | Add-Member -NotePropertyName passHash -NotePropertyValue $usr.passwordHash -Force
                Save-Db $db
            }
            break
        }
    }
    if (-not $hasAdmin) {
        $admHash = Hash-Password "Admin2026!"
        $admUser = @{
            id = "u-admin"
            name = "Админ"
            surname = "Baraka"
            phone = "+998900000000"
            email = "admin@barakashop.uz"
            passHash = $admHash
            role = "admin"
            gender = ""
            birthdate = ""
            createdAt = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
            shop = $null
            addresses = [System.Collections.ArrayList]@()
            wishlist = [System.Collections.ArrayList]@()
            subscriptions = [System.Collections.ArrayList]@()
            bonus = 0
            notifications = [System.Collections.ArrayList]@()
        }
        [void]$db.users.Add($admUser)
        Save-Db $db
    }
    # Prune expired sessions (>24h)
    $nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $ttlMs = 24L * 60 * 60 * 1000
    for ($i = $db.sessions.Count - 1; $i -ge 0; $i--) {
        if (($nowMs - [long]$db.sessions[$i].ts) -ge $ttlMs) { $db.sessions.RemoveAt($i) }
    }
    return $db
}

function Save-Db($db) {
    $json = ($db | ConvertTo-Json -Depth 10 -Compress)
    $tmp = "$dbPath.tmp"
    [System.IO.File]::WriteAllText($tmp, $json, [System.Text.Encoding]::UTF8)
    Move-Item -Path $tmp -Destination $dbPath -Force
}

function Add-SecurityHeaders($res) {
    $res.Headers.Add("X-Content-Type-Options", "nosniff")
    $res.Headers.Add("X-Frame-Options", "DENY")
    $res.Headers.Add("Referrer-Policy", "strict-origin-when-cross-origin")
}

function Read-BodyJson($req, [int]$maxBytes = 262144) {
    if (-not $req.HasEntityBody) { return @{} }
    if ($req.ContentLength64 -gt $maxBytes) { throw "Payload too large" }
    $sr = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
    $txt = $sr.ReadToEnd()
    $sr.Close()
    if ($txt.Length -gt $maxBytes) { throw "Payload too large" }
    if (-not $txt) { return @{} }
    return $jsonSer.DeserializeObject($txt)
}

function Send-Json($res, [int]$status, $obj) {
    $res.StatusCode = $status
    $res.ContentType = "application/json; charset=utf-8"
    $res.Headers.Add("Cache-Control", "no-store")
    Add-SecurityHeaders $res
    $json = ($obj | ConvertTo-Json -Depth 10 -Compress)
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Add-Notification($db, [string]$userId, [string]$text) {
    $u = $db.users | Where-Object { $_.id -eq $userId } | Select-Object -First 1
    if (-not $u) { return }
    $notifs = New-Object System.Collections.ArrayList
    if ($u.notifications) { foreach ($n in $u.notifications) { [void]$notifs.Add($n) } }
    $notifs.Insert(0, @{ id = "n-" + (New-Uid); text = $text; date = [DateTime]::Now.ToString("dd.MM HH:mm"); read = $false })
    while ($notifs.Count -gt 20) { $notifs.RemoveAt($notifs.Count - 1) }
    $u.notifications = $notifs
}

function Sanitize-User($u) {
    if (-not $u) { return $null }
    $wl = New-Object System.Collections.ArrayList
    if ($u.wishlist) { foreach ($w in $u.wishlist) { [void]$wl.Add($w) } }
    $subs = New-Object System.Collections.ArrayList
    if ($u.subscriptions) { foreach ($s in $u.subscriptions) { [void]$subs.Add($s) } }
    $notifs = New-Object System.Collections.ArrayList
    if ($u.notifications) { foreach ($n in $u.notifications) { [void]$notifs.Add($n) } }
    $cartArr = New-Object System.Collections.ArrayList
    if ($u.cart) { foreach ($c in $u.cart) { [void]$cartArr.Add($c) } }
    $recArr = New-Object System.Collections.ArrayList
    if ($u.recent) { foreach ($r in $u.recent) { [void]$recArr.Add($r) } }
    $cmpArr = New-Object System.Collections.ArrayList
    if ($u.compare) { foreach ($cm in $u.compare) { [void]$cmpArr.Add($cm) } }
    $bonusVal = if ($null -ne $u.bonus) { [long]$u.bonus } else { 0 }
    $roleVal = if ($u.role) { [string]$u.role } else { "user" }
    return @{
        id = $u.id
        name = $u.name
        surname = $u.surname
        phone = $u.phone
        email = $u.email
        role = $roleVal
        gender = $u.gender
        birthdate = $u.birthdate
        createdAt = $u.createdAt
        shop = $u.shop
        addresses = $u.addresses
        wishlist = $wl
        subscriptions = $subs
        bonus = $bonusVal
        notifications = $notifs
        cart = $cartArr
        recent = $recArr
        compare = $cmpArr
        city = $u.city
    }
}

function Get-SessionUser($req, $db) {
    $auth = $req.Headers["Authorization"]
    if (-not $auth -or -not $auth.StartsWith("Bearer ")) { return $null }
    $token = $auth.Substring(7).Trim()
    $now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $ttl = 24 * 60 * 60 * 1000
    $sess = $db.sessions | Where-Object { $_.token -eq $token -and ($now - [long]$_.ts) -lt $ttl } | Select-Object -First 1
    if (-not $sess) { return $null }
    $user = $db.users | Where-Object { $_.id -eq $sess.userId } | Select-Object -First 1
    return $user
}

# Initialize DB on startup
$null = Load-Db

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:8765/")
$listener.Start()
Write-Host "Serving API + DB on http://localhost:8765  (Ctrl+C to stop)"

while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    try {
        $path = $req.Url.LocalPath
        $method = $req.HttpMethod.ToUpper()

        if ($path.StartsWith("/api/")) {
            $db = Load-Db
            $now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

            if ($path -eq "/api/health" -and $method -eq "GET") {
                Send-Json $res 200 @{ ok = $true; db = "db.json"; users = $db.users.Count; products = $db.products.Count; orders = $db.orders.Count }
            }
            elseif ($path -eq "/api/promos" -and $method -eq "GET") {
                $activePromos = New-Object System.Collections.ArrayList
                foreach ($pr in $db.promos) {
                    if ($pr.active -eq $true) { [void]$activePromos.Add($pr) }
                }
                Send-Json $res 200 @{ ok = $true; items = $activePromos }
            }
            elseif ($path -eq "/api/products" -and $method -eq "GET") {
                Send-Json $res 200 @{ ok = $true; items = @($db.products) }
            }
            elseif ($path -eq "/api/sellers" -and $method -eq "GET") {
                Send-Json $res 200 @{ ok = $true; items = @($db.sellers) }
            }
            elseif ($path -eq "/api/auth/register" -and $method -eq "POST") {
                $body = Read-BodyJson $req
                $name = ([string]$body.name).Trim()
                $surname = ([string]$body.surname).Trim()
                $phone = ([string]$body.phone).Trim()
                $email = ([string]$body.email).Trim()
                $pass = [string]$body.password

                if (-not $name -or -not $surname -or $phone -notmatch '^\+998\d{9}$' -or $email -notmatch '^[^@]+@[^@]+\.[^@]+$' -or $pass.Length -lt 8 -or $pass -notmatch '\d') {
                    Send-Json $res 400 @{ ok = $false; error = "Некорректные данные регистрации" }
                } elseif ($db.users | Where-Object { $_.phone -eq $phone }) {
                    Send-Json $res 409 @{ ok = $false; error = "Телефон уже зарегистрирован" }
                } elseif ($db.users | Where-Object { $_.email -eq $email }) {
                    Send-Json $res 409 @{ ok = $false; error = "Email уже зарегистрирован" }
                } else {
                    $newUser = @{
                        id = "u-" + (New-Uid)
                        name = $name
                        surname = $surname
                        phone = $phone
                        email = $email
                        passHash = (Hash-Password $pass)
                        gender = ""
                        birthdate = ""
                        createdAt = $now
                        shop = $null
                        addresses = [System.Collections.ArrayList]@()
                    }
                    [void]$db.users.Add($newUser)
                    $token = New-RandomBytesHex 32
                    [void]$db.sessions.Add(@{ token = $token; userId = $newUser.id; ts = $now })
                    Save-Db $db
                    Send-Json $res 201 @{ ok = $true; token = $token; user = (Sanitize-User $newUser) }
                }
            }
            elseif ($path -eq "/api/auth/login" -and $method -eq "POST") {
                $body = Read-BodyJson $req
                $login = ([string]$body.login).Trim()
                $pass = [string]$body.password
                $rlKey = $login.ToLower()
                $rl = if ($db.loginAttempts.ContainsKey($rlKey)) { $db.loginAttempts[$rlKey] } else { @{ fails = 0; lockUntil = 0 } }
                if ($rl.lockUntil -and $now -lt [long]$rl.lockUntil) {
                    $sec = [Math]::Ceiling(([long]$rl.lockUntil - $now) / 1000)
                    Send-Json $res 429 @{ ok = $false; error = "Слишком много попыток. Повторите через $sec сек." }
                } else {
                    $user = $db.users | Where-Object { $_.phone -eq $login -or $_.email -eq $login } | Select-Object -First 1
                    if (-not $user -or -not (Verify-Password $pass $user.passHash)) {
                        if ($rl.lockUntil -and $now -ge [long]$rl.lockUntil) { $rl.fails = 0; $rl.lockUntil = 0 }
                        $rl.fails = [int]$rl.fails + 1
                        if ($rl.fails -ge 5) { $rl.lockUntil = $now + 60000; $rl.fails = 0 }
                        $db.loginAttempts[$rlKey] = $rl
                        Save-Db $db
                        $msg = if ($rl.lockUntil -gt $now) { "Слишком много попыток. Повторите через 60 сек." } else { "Неверный логин или пароль" }
                        Send-Json $res 401 @{ ok = $false; error = $msg }
                    } else {
                        if ($db.loginAttempts.ContainsKey($rlKey)) { $db.loginAttempts.Remove($rlKey) }
                        $token = New-RandomBytesHex 32
                        [void]$db.sessions.Add(@{ token = $token; userId = $user.id; ts = $now })
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true; token = $token; user = (Sanitize-User $user) }
                    }
                }
            }
            elseif ($path -eq "/api/auth/me" -and $method -eq "GET") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else { Send-Json $res 200 @{ ok = $true; user = (Sanitize-User $user) } }
            }
            elseif ($path -eq "/api/auth/logout" -and $method -eq "POST") {
                $auth = $req.Headers["Authorization"]
                if ($auth -and $auth.StartsWith("Bearer ")) {
                    $token = $auth.Substring(7).Trim()
                    for ($i = $db.sessions.Count - 1; $i -ge 0; $i--) {
                        if ($db.sessions[$i].token -eq $token) { $db.sessions.RemoveAt($i) }
                    }
                    Save-Db $db
                }
                Send-Json $res 200 @{ ok = $true }
            }
            elseif ($path -eq "/api/auth/logout-all" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    for ($i = $db.sessions.Count - 1; $i -ge 0; $i--) {
                        if ($db.sessions[$i].userId -eq $user.id) { $db.sessions.RemoveAt($i) }
                    }
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true }
                }
            }
            elseif ($path -eq "/api/auth/password" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $body = Read-BodyJson $req
                    $curPass = [string]$body.currentPassword
                    $newPass = [string]$body.newPassword
                    if (-not (Verify-Password $curPass $user.passHash)) {
                        Send-Json $res 400 @{ ok = $false; error = "Текущий пароль неверен" }
                    } elseif ($newPass.Length -lt 8 -or $newPass.Length -gt 128 -or $newPass -notmatch '\d' -or $newPass -notmatch '[a-zA-Zа-яА-Я]') {
                        Send-Json $res 400 @{ ok = $false; error = "Новый пароль: от 8 символов, буквы и цифры" }
                    } else {
                        $user.passHash = Hash-Password $newPass
                        $auth = $req.Headers["Authorization"]
                        $curToken = if ($auth -and $auth.StartsWith("Bearer ")) { $auth.Substring(7).Trim() } else { "" }
                        for ($i = $db.sessions.Count - 1; $i -ge 0; $i--) {
                            if ($db.sessions[$i].userId -eq $user.id -and $db.sessions[$i].token -ne $curToken) {
                                $db.sessions.RemoveAt($i)
                            }
                        }
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true }
                    }
                }
            }
            elseif ($path -eq "/api/user/wishlist" -and $method -eq "PUT") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $body = Read-BodyJson $req
                    $wl = New-Object System.Collections.ArrayList
                    if ($body.items) {
                        foreach ($wid in $body.items) {
                            $s = [string]$wid
                            if ($db.products | Where-Object { $_.id -eq $s }) { [void]$wl.Add($s) }
                        }
                    }
                    $user | Add-Member -NotePropertyName wishlist -NotePropertyValue $wl -Force
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true; wishlist = $wl }
                }
            }
            elseif ($path -eq "/api/user/cart" -and $method -eq "PUT") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $body = Read-BodyJson $req
                    $cartList = New-Object System.Collections.ArrayList
                    if ($body.items) {
                        foreach ($ci in $body.items) {
                            $cid = [string]$ci.id
                            $qty = [int]$ci.qty
                            if ($cid -and $qty -gt 0 -and ($db.products | Where-Object { $_.id -eq $cid })) {
                                [void]$cartList.Add(@{ id = $cid; qty = [Math]::Min(99, $qty) })
                            }
                        }
                    }
                    $user | Add-Member -NotePropertyName cart -NotePropertyValue $cartList -Force
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true; cart = $cartList }
                }
            }
            elseif ($path -eq "/api/user/state" -and $method -eq "PUT") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $body = Read-BodyJson $req
                    if ($null -ne $body.recent) {
                        $recList = New-Object System.Collections.ArrayList
                        foreach ($rid in $body.recent) {
                            $s = [string]$rid
                            if ($s -and ($db.products | Where-Object { $_.id -eq $s })) { [void]$recList.Add($s) }
                            if ($recList.Count -ge 12) { break }
                        }
                        $user | Add-Member -NotePropertyName recent -NotePropertyValue $recList -Force
                    }
                    if ($null -ne $body.compare) {
                        $cmpList = New-Object System.Collections.ArrayList
                        foreach ($cmid in $body.compare) {
                            $s = [string]$cmid
                            if ($s -and ($db.products | Where-Object { $_.id -eq $s })) { [void]$cmpList.Add($s) }
                            if ($cmpList.Count -ge 4) { break }
                        }
                        $user | Add-Member -NotePropertyName compare -NotePropertyValue $cmpList -Force
                    }
                    if ($null -ne $body.city) {
                        $user | Add-Member -NotePropertyName city -NotePropertyValue ([string]$body.city).Trim() -Force
                    }
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true; user = (Sanitize-User $user) }
                }
            }
            elseif ($path -match '^/api/sellers/([^/]+)/subscribe$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $sid = $Matches[1]
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $seller = $db.sellers | Where-Object { $_.id -eq $sid } | Select-Object -First 1
                    if (-not $seller) { Send-Json $res 404 @{ ok = $false; error = "Продавец не найден" } }
                    else {
                        $subs = New-Object System.Collections.ArrayList
                        if ($user.subscriptions) { foreach ($x in $user.subscriptions) { [void]$subs.Add($x) } }
                        $isSub = $false
                        if ($subs.Contains($sid)) {
                            $subs.Remove($sid)
                            $seller.subs = [Math]::Max(0, [int]$seller.subs - 1)
                        } else {
                            [void]$subs.Add($sid)
                            $seller.subs = [int]$seller.subs + 1
                            $isSub = $true
                        }
                        $user.subscriptions = $subs
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true; subscribed = $isSub; subsCount = $seller.subs; subscriptions = $subs }
                    }
                }
            }
            elseif ($path -eq "/api/auth/profile" -and $method -eq "PUT") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $body = Read-BodyJson $req
                    if ($body.ContainsKey("name") -and ([string]$body.name).Trim()) { $user.name = ([string]$body.name).Trim() }
                    if ($body.ContainsKey("surname")) { $user.surname = ([string]$body.surname).Trim() }
                    if ($body.ContainsKey("phone") -and ([string]$body.phone).Trim() -match '^\+998\d{9}$') {
                        $newPhone = ([string]$body.phone).Trim()
                        if (-not ($db.users | Where-Object { $_.phone -eq $newPhone -and $_.id -ne $user.id })) { $user.phone = $newPhone }
                    }
                    if ($body.ContainsKey("email") -and ([string]$body.email).Trim() -match '^[^@]+@[^@]+\.[^@]+$') {
                        $newEmail = ([string]$body.email).Trim()
                        if (-not ($db.users | Where-Object { $_.email -eq $newEmail -and $_.id -ne $user.id })) { $user.email = $newEmail }
                    }
                    if ($body.ContainsKey("gender")) { $user.gender = [string]$body.gender }
                    if ($body.ContainsKey("birthdate")) { $user.birthdate = [string]$body.birthdate }
                    if ($body.ContainsKey("addresses") -and $null -ne $body.addresses) {
                        $al = New-Object System.Collections.ArrayList
                        foreach ($a in $body.addresses) { [void]$al.Add($a) }
                        $user.addresses = $al
                    }
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true; user = (Sanitize-User $user) }
                }
            }
            elseif ($path -eq "/api/sellers" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $body = Read-BodyJson $req
                    $name = ([string]$body.name).Trim()
                    $desc = ([string]$body.desc).Trim()
                    $logo = ([string]$body.logo).Trim()
                    if (-not $logo) { $logo = $name.Substring(0, [Math]::Min(2, $name.Length)).ToUpper() }
                    if (-not $name) { Send-Json $res 400 @{ ok = $false; error = "Введите название магазина" } }
                    else {
                        $shopId = "us-" + (New-Uid)
                        $user.shop = @{ id = $shopId; name = $name; desc = $desc; logo = $logo }
                        $newSeller = @{
                            id = $shopId; name = $name; desc = $desc; logo = $logo;
                            banner = "linear-gradient(135deg,#0F6B4D,#0A4D37)";
                            rating = 5.0; orders = 0; since = [DateTime]::UtcNow.ToString("o"); subs = 0
                        }
                        [void]$db.sellers.Add($newSeller)
                        Save-Db $db
                        Send-Json $res 201 @{ ok = $true; seller = $newSeller; user = (Sanitize-User $user) }
                    }
                }
            }
            elseif ($path -eq "/api/products" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user -or -not $user.shop) { Send-Json $res 403 @{ ok = $false; error = "Требуется аккаунт продавца" } }
                else {
                    $body = Read-BodyJson $req
                    $name = ([string]$body.name).Trim()
                    $cat = ([string]$body.cat).Trim()
                    $subcat = ([string]$body.subcat).Trim()
                    $price = [int]$body.price
                    $oldPrice = if ($body.oldPrice) { [int]$body.oldPrice } else { $null }
                    $img = ([string]$body.img).Trim()
                    if ($img -notmatch '^(https?://|/uploads/)') { $img = "" }
                    $stockVal = if ($null -ne $body.stock) { [Math]::Max(0, [int]$body.stock) } else { 15 }
                    $bg = ([string]$body.bg).Trim()
                    if (-not $bg -or $bg -notmatch '^#[0-9a-fA-F]{3,8}$') { $bg = "#F1F5F9" }
                    if (-not $name -or $name.Length -gt 120 -or $price -le 0 -or $price -gt 500000000 -or $cat -notin @("Электроника","Одежда","Красота","Дом","Спорт")) {
                        Send-Json $res 400 @{ ok = $false; error = "Некорректные данные товара" }
                    }
                    else {
                        $newProd = @{
                            id = "up-" + (New-Uid)
                            name = $name; cat = $cat; subcat = $subcat; price = $price; oldPrice = $oldPrice;
                            rating = 5.0; reviews = 0; img = $img; bg = $bg; sellerId = $user.shop.id; badge = $null; stock = $stockVal
                        }
                        [void]$db.products.Add($newProd)
                        Save-Db $db
                        Send-Json $res 201 @{ ok = $true; product = $newProd }
                    }
                }
            }
            elseif ($path -eq "/api/upload" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $body = Read-BodyJson $req 2097152
                    $dataUrl = [string]$body.dataUrl
                    if ($dataUrl -match '^data:image/(png|jpeg|jpg|webp);base64,(.+)$') {
                        $ext = if ($Matches[1] -eq "jpeg") { "jpg" } else { $Matches[1] }
                        $rawBytes = [Convert]::FromBase64String($Matches[2])
                        if ($rawBytes.Length -gt 1572864) {
                            Send-Json $res 400 @{ ok = $false; error = "Файл слишком большой (макс 1.5 МБ)" }
                        } else {
                            $upDir = Join-Path $root "uploads"
                            if (-not (Test-Path $upDir)) { New-Item -ItemType Directory -Path $upDir | Out-Null }
                            $fname = "img-" + (New-Uid) + "." + $ext
                            [System.IO.File]::WriteAllBytes((Join-Path $upDir $fname), $rawBytes)
                            Send-Json $res 201 @{ ok = $true; url = "/uploads/$fname" }
                        }
                    } else {
                        Send-Json $res 400 @{ ok = $false; error = "Поддерживаются только PNG, JPG и WEBP" }
                    }
                }
            }
            elseif ($path -match '^/api/products/([^/]+)$' -and $method -eq "DELETE") {
                $user = Get-SessionUser $req $db
                $prodId = $Matches[1]
                if (-not $user -or -not $user.shop) { Send-Json $res 403 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $removed = $false
                    for ($i = $db.products.Count - 1; $i -ge 0; $i--) {
                        if ($db.products[$i].id -eq $prodId -and $db.products[$i].sellerId -eq $user.shop.id) {
                            $db.products.RemoveAt($i)
                            $removed = $true
                        }
                    }
                    if ($removed) { Save-Db $db; Send-Json $res 200 @{ ok = $true } }
                    else { Send-Json $res 404 @{ ok = $false; error = "Товар не найден" } }
                }
            }
            elseif ($path -eq "/api/orders" -and $method -eq "GET") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    $myOrders = New-Object System.Collections.ArrayList
                    foreach ($o in $db.orders) { if ($o.userId -eq $user.id) { [void]$myOrders.Add($o) } }
                    Send-Json $res 200 @{ ok = $true; items = $myOrders }
                }
            }
            elseif ($path -eq "/api/orders" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $body = Read-BodyJson $req
                    $reqItems = $body.items
                    $promoCode = if ($body.promoCode) { ([string]$body.promoCode).Trim().ToUpper() } else { $null }
                    if (-not $reqItems -or $reqItems.Count -eq 0) {
                        Send-Json $res 400 @{ ok = $false; error = "Корзина пуста" }
                    } else {
                        $orderItems = New-Object System.Collections.ArrayList
                        [long]$subtotal = 0
                        foreach ($ri in $reqItems) {
                            $p = $db.products | Where-Object { $_.id -eq $ri.id } | Select-Object -First 1
                            $qty = [Math]::Min(99, [Math]::Max(1, [int]$ri.qty))
                            if ($p) {
                                $varLabel = if ($ri.variant) { ([string]$ri.variant).Trim() } else { "" }
                                $unitPrice = [long]$p.price
                                $subtotal += ($unitPrice * $qty)
                                [void]$orderItems.Add(@{ id = $p.id; name = $p.name; price = $unitPrice; qty = $qty; sellerId = $p.sellerId; variant = $varLabel })
                                $curStock = if ($null -ne $p.stock) { [int]$p.stock } else { 15 }
                                $p | Add-Member -NotePropertyName stock -NotePropertyValue ([Math]::Max(0, $curStock - $qty)) -Force
                                $sel = $db.sellers | Where-Object { $_.id -eq $p.sellerId } | Select-Object -First 1
                                if ($sel) { $sel.orders = [int]$sel.orders + 1 }
                            }
                        }
                        if ($orderItems.Count -eq 0) {
                            Send-Json $res 400 @{ ok = $false; error = "Товары не найдены" }
                        } else {
                            [long]$discount = 0
                            $appliedPromo = $null
                            if ($promoCode) {
                                $pr = $db.promos | Where-Object { $_.code -eq $promoCode -and $_.active -eq $true } | Select-Object -First 1
                                if ($pr -and $subtotal -ge [long]$pr.minOrder) {
                                    $isNewOk = (-not $pr.newOnly) -or (($now - [long]$user.createdAt) -lt (30L * 24 * 60 * 60 * 1000))
                                    if ($isNewOk) {
                                        if ($pr.type -eq "percent") { $discount = [Math]::Round($subtotal * ([double]$pr.value / 100.0)) }
                                        else { $discount = [Math]::Min($subtotal, [long]$pr.value) }
                                        $appliedPromo = $pr.code
                                    }
                                }
                            }
                            $deliveryType = if ($body.deliveryType -eq "courier") { "courier" } else { "pvz" }
                            $city = if ($body.city) { ([string]$body.city).Trim() } else { "Ташкент" }
                            $pickupPoint = if ($body.pickupPoint) { ([string]$body.pickupPoint).Trim() } else { "$city — Центральный ПВЗ" }
                            $paymentMethod = if ($body.paymentMethod) { ([string]$body.paymentMethod).Trim() } else { "card" }
                            [long]$deliveryFee = if ($deliveryType -eq "courier" -and $subtotal -lt 500000) { 25000 } else { 0 }
                            [long]$curBonus = if ($null -ne $user.bonus) { [long]$user.bonus } else { 0 }
                            [long]$afterPromo = [Math]::Max(0, $subtotal - $discount)
                            [long]$bonusUsed = 0
                            if ($body.useBonus -eq $true -and $curBonus -gt 0 -and $afterPromo -gt 0) {
                                $bonusUsed = [Math]::Min($curBonus, [long][Math]::Round($afterPromo * 0.5))
                            }
                            $total = [Math]::Max(0, $afterPromo - $bonusUsed + $deliveryFee)
                            [long]$earnedBonus = [long][Math]::Round($total * 0.02)
                            $user.bonus = [Math]::Max(0, $curBonus - $bonusUsed + $earnedBonus)
                            $orderId = "UZ-" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds().ToString("X")
                            $rng = Get-Random -Minimum 100000 -Maximum 999999
                            $pickupCode = ($rng.ToString().Substring(0,3)) + "-" + ($rng.ToString().Substring(3,3))
                            $order = @{
                                id = $orderId
                                pickupCode = $pickupCode
                                userId = $user.id
                                date = [DateTime]::UtcNow.ToString("o")
                                status = "processing"
                                items = $orderItems
                                subtotal = $subtotal
                                discount = $discount
                                bonusUsed = $bonusUsed
                                earnedBonus = $earnedBonus
                                deliveryFee = $deliveryFee
                                deliveryType = $deliveryType
                                city = $city
                                pickupPoint = $pickupPoint
                                paymentMethod = $paymentMethod
                                total = $total
                                promoCode = $appliedPromo
                            }
                            $db.orders.Insert(0, $order)
                            Add-Notification $db $user.id "Заказ $orderId оформлен (+$earnedBonus бонусов)"
                            Save-Db $db
                            Send-Json $res 201 @{ ok = $true; order = $order; bonus = $user.bonus; notifications = $user.notifications }
                        }
                    }
                }
            }
            elseif ($path -match '^/api/orders/([^/]+)/cancel$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $oid = $Matches[1]
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $target = $db.orders | Where-Object { $_.id -eq $oid -and $_.userId -eq $user.id } | Select-Object -First 1
                    if (-not $target) { Send-Json $res 404 @{ ok = $false; error = "Заказ не найден" } }
                    elseif ($target.status -ne "processing") { Send-Json $res 400 @{ ok = $false; error = "Нельзя отменить этот заказ" } }
                    else {
                        $target.status = "cancelled"
                        [long]$curB = if ($null -ne $user.bonus) { [long]$user.bonus } else { 0 }
                        [long]$usedB = if ($null -ne $target.bonusUsed) { [long]$target.bonusUsed } else { 0 }
                        [long]$earnedB = if ($null -ne $target.earnedBonus) { [long]$target.earnedBonus } else { 0 }
                        $user.bonus = [Math]::Max(0, $curB + $usedB - $earnedB)
                        Add-Notification $db $user.id "Заказ $oid отменён"
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true; order = $target; bonus = $user.bonus; notifications = $user.notifications }
                    }
                }
            }
            elseif ($path -match '^/api/products/([^/]+)$' -and $method -eq "PUT") {
                $user = Get-SessionUser $req $db
                $prodId = $Matches[1]
                if (-not $user -or -not $user.shop) { Send-Json $res 403 @{ ok = $false; error = "Требуется аккаунт продавца" } }
                else {
                    $prod = $db.products | Where-Object { $_.id -eq $prodId -and $_.sellerId -eq $user.shop.id } | Select-Object -First 1
                    if (-not $prod) { Send-Json $res 404 @{ ok = $false; error = "Товар не найден" } }
                    else {
                        $body = Read-BodyJson $req
                        $name = ([string]$body.name).Trim()
                        $price = [int]$body.price
                        $oldPrice = if ($body.oldPrice) { [int]$body.oldPrice } else { $null }
                        $img = ([string]$body.img).Trim()
                        if ($name -and $name.Length -le 120) { $prod.name = $name }
                        if ($price -gt 0 -and $price -le 500000000) { $prod.price = $price }
                        $prod.oldPrice = $oldPrice
                        if ($img -match '^(https?://|/uploads/)') { $prod.img = $img }
                        if ($null -ne $body.stock) { $prod | Add-Member -NotePropertyName stock -NotePropertyValue ([Math]::Max(0, [int]$body.stock)) -Force }
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true; product = $prod }
                    }
                }
            }
            elseif ($path -eq "/api/seller/orders" -and $method -eq "GET") {
                $user = Get-SessionUser $req $db
                if (-not $user -or -not $user.shop) { Send-Json $res 403 @{ ok = $false; error = "Требуется аккаунт продавца" } }
                else {
                    $sid = $user.shop.id
                    $list = New-Object System.Collections.ArrayList
                    foreach ($o in $db.orders) {
                        $myItems = New-Object System.Collections.ArrayList
                        foreach ($it in $o.items) {
                            $pRef = $db.products | Where-Object { $_.id -eq $it.id } | Select-Object -First 1
                            $itSid = if ($it.sellerId) { $it.sellerId } elseif ($pRef) { $pRef.sellerId } else { "" }
                            if ($itSid -eq $sid) { [void]$myItems.Add($it) }
                        }
                        if ($myItems.Count -gt 0) {
                            [void]$list.Add(@{ id = $o.id; date = $o.date; status = $o.status; city = $o.city; pickupPoint = $o.pickupPoint; items = $myItems })
                        }
                    }
                    Send-Json $res 200 @{ ok = $true; items = $list }
                }
            }
            elseif ($path -match '^/api/seller/orders/([^/]+)/status$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $oid = $Matches[1]
                if (-not $user -or -not $user.shop) { Send-Json $res 403 @{ ok = $false; error = "Требуется аккаунт продавца" } }
                else {
                    $body = Read-BodyJson $req
                    $st = [string]$body.status
                    if ($st -notin @("processing","shipping","delivered")) {
                        Send-Json $res 400 @{ ok = $false; error = "Недопустимый статус" }
                    } else {
                        $ord = $db.orders | Where-Object { $_.id -eq $oid } | Select-Object -First 1
                        if (-not $ord) { Send-Json $res 404 @{ ok = $false; error = "Заказ не найден" } }
                        else {
                            $ord.status = $st
                            $stLabel = switch($st) { "shipping"{"В пути"} "delivered"{"Доставлен"} default{"В обработке"} }
                            Add-Notification $db $ord.userId "Статус заказа $oid изменён: $stLabel"
                            Save-Db $db
                            Send-Json $res 200 @{ ok = $true; order = $ord }
                        }
                    }
                }
            }
            elseif ($path -eq "/api/questions" -and $method -eq "GET") {
                $prodId = $req.QueryString["productId"]
                $list = New-Object System.Collections.ArrayList
                if ($prodId -and $db.questions.ContainsKey($prodId) -and $null -ne $db.questions[$prodId]) {
                    foreach ($q in $db.questions[$prodId]) { [void]$list.Add($q) }
                }
                Send-Json $res 200 @{ ok = $true; items = $list }
            }
            elseif ($path -eq "/api/questions" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $body = Read-BodyJson $req
                    $prodId = ([string]$body.productId).Trim()
                    $text = ([string]$body.text).Trim()
                    if (-not $prodId -or -not $text -or $text.Length -gt 500) {
                        Send-Json $res 400 @{ ok = $false; error = "Введите корректный вопрос" }
                    } else {
                        if (-not $db.questions.ContainsKey($prodId)) { $db.questions[$prodId] = [System.Collections.ArrayList]@() }
                        $qObj = @{
                            id = "q-" + (New-Uid)
                            userId = $user.id
                            author = ("$($user.name) $($user.surname)").Trim()
                            date = [DateTime]::Now.ToString("dd.MM.yyyy")
                            text = $text
                            answer = $null
                        }
                        if ($db.questions[$prodId] -isnot [System.Collections.ArrayList]) {
                            $al = New-Object System.Collections.ArrayList
                            foreach ($x in $db.questions[$prodId]) { [void]$al.Add($x) }
                            $db.questions[$prodId] = $al
                        }
                        $db.questions[$prodId].Insert(0, $qObj)
                        Save-Db $db
                        Send-Json $res 201 @{ ok = $true; question = $qObj }
                    }
                }
            }
            elseif ($path -match '^/api/questions/([^/]+)/answer$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $qid = $Matches[1]
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $body = Read-BodyJson $req
                    $prodId = ([string]$body.productId).Trim()
                    $ansText = ([string]$body.answer).Trim()
                    if (-not $prodId -or -not $ansText) { Send-Json $res 400 @{ ok = $false; error = "Введите ответ" } }
                    else {
                        $foundQ = $null
                        if ($db.questions.ContainsKey($prodId)) {
                            $foundQ = $db.questions[$prodId] | Where-Object { $_.id -eq $qid } | Select-Object -First 1
                        }
                        if (-not $foundQ) { Send-Json $res 404 @{ ok = $false; error = "Вопрос не найден" } }
                        else {
                            $senderName = if ($user.shop) { $user.shop.name } else { ("$($user.name) $($user.surname)").Trim() }
                            $foundQ.answer = @{ author = $senderName; date = [DateTime]::Now.ToString("dd.MM.yyyy"); text = $ansText }
                            if ($foundQ.userId) { Add-Notification $db $foundQ.userId "Получен ответ на ваш вопрос о товаре" }
                            Save-Db $db
                            Send-Json $res 200 @{ ok = $true; question = $foundQ }
                        }
                    }
                }
            }
            elseif ($path -eq "/api/notifications/read" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Не авторизован" } }
                else {
                    if ($user.notifications) { foreach ($n in $user.notifications) { $n.read = $true } }
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true; notifications = $user.notifications }
                }
            }
            elseif ($path -eq "/api/admin/overview" -and $method -eq "GET") {
                $user = Get-SessionUser $req $db
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                else {
                    $safeUsers = New-Object System.Collections.ArrayList
                    foreach ($u in $db.users) { [void]$safeUsers.Add((Sanitize-User $u)) }
                    [long]$totalRev = 0
                    $activeOrders = 0
                    foreach ($o in $db.orders) {
                        if ($o.status -ne "cancelled") { $totalRev += [long]$o.total }
                        if ($o.status -eq "processing" -or $o.status -eq "shipping") { $activeOrders++ }
                    }
                    Send-Json $res 200 @{
                        ok = $true
                        stats = @{
                            usersCount = $db.users.Count
                            sellersCount = $db.sellers.Count
                            productsCount = $db.products.Count
                            ordersCount = $db.orders.Count
                            activeOrders = $activeOrders
                            totalRevenue = $totalRev
                        }
                        users = $safeUsers
                        sellers = @($db.sellers)
                        products = @($db.products)
                        orders = @($db.orders)
                        promos = @($db.promos)
                    }
                }
            }
            elseif ($path -eq "/api/admin/promos" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                else {
                    $body = Read-BodyJson $req
                    $code = ([string]$body.code).Trim().ToUpper()
                    $ptype = if ($body.type -eq "fixed") { "fixed" } else { "percent" }
                    $pval = [long]$body.value
                    $minOrd = if ($null -ne $body.minOrder) { [Math]::Max(0, [long]$body.minOrder) } else { 0 }
                    $desc = ([string]$body.desc).Trim()
                    if (-not $code -or $code -notmatch '^[A-Z0-9_-]{3,20}$' -or $pval -le 0) {
                        Send-Json $res 400 @{ ok = $false; error = "Некорректный промокод или значение" }
                    } else {
                        $existing = $db.promos | Where-Object { $_.code -eq $code } | Select-Object -First 1
                        if ($existing) {
                            $existing.type = $ptype; $existing.value = $pval; $existing.minOrder = $minOrd
                            $existing.active = if ($null -ne $body.active) { [bool]$body.active } else { $true }
                            if ($desc) { $existing.desc = $desc }
                        } else {
                            if (-not $desc) { $desc = if ($ptype -eq "percent") { "Скидка $pval%" } else { "Скидка $pval сум" } }
                            [void]$db.promos.Add(@{ code=$code; type=$ptype; value=$pval; minOrder=$minOrd; newOnly=$false; active=$true; desc=$desc })
                        }
                        Save-Db $db
                        Send-Json $res 201 @{ ok = $true; promos = @($db.promos) }
                    }
                }
            }
            elseif ($path -match '^/api/admin/promos/([^/]+)$' -and $method -eq "DELETE") {
                $user = Get-SessionUser $req $db
                $code = ([string]$Matches[1]).ToUpper()
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                else {
                    for ($i = $db.promos.Count - 1; $i -ge 0; $i--) {
                        if ($db.promos[$i].code -eq $code) { $db.promos.RemoveAt($i) }
                    }
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true; promos = @($db.promos) }
                }
            }
            elseif ($path -match '^/api/admin/products/([^/]+)/badge$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $prodId = $Matches[1]
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                else {
                    $body = Read-BodyJson $req
                    $prod = $db.products | Where-Object { $_.id -eq $prodId } | Select-Object -First 1
                    if (-not $prod) { Send-Json $res 404 @{ ok = $false; error = "Товар не найден" } }
                    else {
                        $b = if ($body.badge) { ([string]$body.badge).Trim() } else { $null }
                        $prod | Add-Member -NotePropertyName badge -NotePropertyValue $b -Force
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true; product = $prod }
                    }
                }
            }
            elseif ($path -match '^/api/admin/products/([^/]+)$' -and $method -eq "DELETE") {
                $user = Get-SessionUser $req $db
                $prodId = $Matches[1]
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                else {
                    for ($i = $db.products.Count - 1; $i -ge 0; $i--) {
                        if ($db.products[$i].id -eq $prodId) { $db.products.RemoveAt($i) }
                    }
                    Save-Db $db
                    Send-Json $res 200 @{ ok = $true }
                }
            }
            elseif ($path -match '^/api/admin/orders/([^/]+)/status$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $oid = $Matches[1]
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                else {
                    $body = Read-BodyJson $req
                    $st = [string]$body.status
                    if ($st -notin @("processing","shipping","delivered","cancelled")) { Send-Json $res 400 @{ ok = $false; error = "Некорректный статус" } }
                    else {
                        $ord = $db.orders | Where-Object { $_.id -eq $oid } | Select-Object -First 1
                        if (-not $ord) { Send-Json $res 404 @{ ok = $false; error = "Заказ не найден" } }
                        else {
                            $ord.status = $st
                            Add-Notification $db $ord.userId "Статус заказа $oid обновлён администратором: $st"
                            Save-Db $db
                            Send-Json $res 200 @{ ok = $true; order = $ord }
                        }
                    }
                }
            }
            elseif ($path -match '^/api/admin/users/([^/]+)/role$' -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                $uid = $Matches[1]
                if (-not $user -or $user.role -ne "admin") { Send-Json $res 403 @{ ok = $false; error = "Требуются права администратора" } }
                elseif ($uid -eq $user.id) { Send-Json $res 400 @{ ok = $false; error = "Нельзя изменить свою роль" } }
                else {
                    $body = Read-BodyJson $req
                    $newRole = if ($body.role -eq "admin") { "admin" } else { "user" }
                    $target = $db.users | Where-Object { $_.id -eq $uid } | Select-Object -First 1
                    if (-not $target) { Send-Json $res 404 @{ ok = $false; error = "Пользователь не найден" } }
                    else {
                        $target | Add-Member -NotePropertyName role -NotePropertyValue $newRole -Force
                        Save-Db $db
                        Send-Json $res 200 @{ ok = $true; user = (Sanitize-User $target) }
                    }
                }
            }
            elseif ($path -eq "/api/reviews" -and $method -eq "GET") {
                $prodId = $req.QueryString["productId"]
                $list = New-Object System.Collections.ArrayList
                if ($prodId -and $db.reviews.ContainsKey($prodId) -and $null -ne $db.reviews[$prodId]) {
                    foreach ($r in $db.reviews[$prodId]) { [void]$list.Add($r) }
                }
                Send-Json $res 200 @{ ok = $true; items = $list }
            }
            elseif ($path -eq "/api/reviews" -and $method -eq "POST") {
                $user = Get-SessionUser $req $db
                if (-not $user) { Send-Json $res 401 @{ ok = $false; error = "Требуется авторизация" } }
                else {
                    $body = Read-BodyJson $req
                    $prodId = ([string]$body.productId).Trim()
                    $text = ([string]$body.text).Trim()
                    $stars = [Math]::Min(5, [Math]::Max(1, [int]$body.stars))
                    if (-not $prodId -or -not $text) { Send-Json $res 400 @{ ok = $false; error = "Введите текст отзыва" } }
                    else {
                        if (-not $db.reviews.ContainsKey($prodId)) { $db.reviews[$prodId] = [System.Collections.ArrayList]@() }
                        $rev = @{
                            author = ("$($user.name) $($user.surname)").Trim()
                            date = [DateTime]::Now.ToString("dd.MM.yyyy")
                            stars = $stars
                            text = $text
                        }
                        if ($db.reviews[$prodId] -isnot [System.Collections.ArrayList]) {
                            $al = New-Object System.Collections.ArrayList
                            foreach ($r in $db.reviews[$prodId]) { [void]$al.Add($r) }
                            $db.reviews[$prodId] = $al
                        }
                        $db.reviews[$prodId].Insert(0, $rev)
                        Save-Db $db
                        Send-Json $res 201 @{ ok = $true; review = $rev }
                    }
                }
            }
            else {
                Send-Json $res 404 @{ ok = $false; error = "Endpoint not found" }
            }
        }
        else {
            # Static files (block direct access to data/db.json)
            $local = $path.TrimStart("/").Replace("/", "\")
            if (-not $local) { $local = "index.html" }
            $fullRoot = [System.IO.Path]::GetFullPath($root)
            $file = [System.IO.Path]::GetFullPath((Join-Path $fullRoot $local))
            if (-not $file.StartsWith($fullRoot) -or $local.StartsWith("data\")) {
                $res.StatusCode = 403
            }
            else {
                if (-not (Test-Path $file -PathType Leaf) -and -not [System.IO.Path]::GetExtension($local)) {
                    $file = Join-Path $fullRoot "index.html"
                }
                if (Test-Path $file -PathType Leaf) {
                    $bytes = [System.IO.File]::ReadAllBytes($file)
                    $ext = [System.IO.Path]::GetExtension($file)
                    $res.ContentType = switch ($ext) {
                        ".html" { "text/html; charset=utf-8" }
                        ".css"  { "text/css" }
                        ".js"   { "application/javascript" }
                        ".png"  { "image/png" }
                        ".jpg"  { "image/jpeg" }
                        ".jpeg" { "image/jpeg" }
                        ".webp" { "image/webp" }
                        default { "application/octet-stream" }
                    }
                    Add-SecurityHeaders $res
                    $res.ContentLength64 = $bytes.Length
                    $res.OutputStream.Write($bytes, 0, $bytes.Length)
                }
                else {
                    $res.StatusCode = 404
                }
            }
        }
    }
    catch {
        Write-Warning ("API Error: " + $_.Exception.Message)
        try { Send-Json $res 500 @{ ok = $false; error = "Внутренняя ошибка сервера" } } catch {}
    }
    finally {
        try { $res.Close() } catch {}
    }
}
