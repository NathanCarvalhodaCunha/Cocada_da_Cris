const announcer = document.getElementById("announcer")
const storeStatus = document.getElementById("store-status")
const storeHours = document.getElementById("store-hours")
const storeAddress = document.getElementById("store-address")
const storePhone = document.getElementById("store-phone")
const footerHours = document.getElementById("footer-hours")
const closedNote = document.getElementById("closed-note")
const closedWarn = document.getElementById("closed-warn")
const party = document.getElementById("party")
const partyFlavors = document.getElementById("party-flavors")
const productTemplate = document.getElementById("product-template")
const cartBar = document.getElementById("cart-bar")
const cartBtn = document.getElementById("cart-btn")
const cartCounter = document.getElementById("cart-count")
const cartBarTotal = document.getElementById("cart-bar-total")
const cartModal = document.getElementById("cart-modal")
const cartTitle = document.getElementById("cart-title")
const closeModalBtn = document.getElementById("close-modal-btn")
const cartNote = document.getElementById("cart-note")
const cartItemsContainer = document.getElementById("cart-items")
const cartTotal = document.getElementById("cart-total")
const customerInput = document.getElementById("customer")
const customerWarn = document.getElementById("customer-warn")
const dayChoices = document.getElementById("day")
const dayWarn = document.getElementById("day-warn")
const dateField = document.getElementById("date-field")
const dateInput = document.getElementById("date")
const deliveryChoices = document.getElementById("delivery")
const deliveryWarn = document.getElementById("delivery-warn")
const payment = document.getElementById("payment")
const paymentWarn = document.getElementById("payment-warn")
const changeField = document.getElementById("change-field")
const changeInput = document.getElementById("change")
const notesInput = document.getElementById("notes")
const checkoutBtn = document.getElementById("checkout-btn")
const checkoutLabel = document.getElementById("checkout-label")
const orderNumber = document.getElementById("order-number")
const resendBtn = document.getElementById("resend-btn")
const clearCartBtn = document.getElementById("clear-cart-btn")
const backToCartBtn = document.getElementById("back-to-cart-btn")

const MAX_QUANTITY = 99
const CART_KEY = "cocada-da-cris-carrinho"
const MENU_KEY = "cocada-da-cris-cardapio"
const OUTBOX_KEY = "cocada-da-cris-pedidos"
const STORAGE_TIME = 48 * 60 * 60 * 1000 // o carrinho fica salvo por 48 horas
const MENU_INTERVAL = 60 * 1000

// O sistema onde a Cris cuida dos preços e das encomendas. Sem resposta dele, o site funciona igual
const systemUrl = location.hostname === "localhost" ? "http://localhost:5190" : "https://sistemacocadadacris.vercel.app"

// O endereço curto (wa.me) troca emoji por "�" no caminho; o que está no botão entrega o texto inteiro
const whatsappUrl = checkoutBtn.href
const sendLabel = checkoutLabel.textContent

/** Dinheiro: as contas são feitas em centavos para não errar no arredondamento **/

// Entende "R$ 14,00", "R$ 14.00" e "R$ 1.190" (ponto antes de três números é milhar)
function parsePrice(text){
    const number = text.replace(/[^\d.,]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")
    return Math.round(parseFloat(number) * 100)
}

function formatPrice(cents){
    return (cents / 100)
        .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
        .replace(/\s/g, " ")
}

/** O que fica salvo no aparelho do cliente **/

function readStorage(key){
    try{
        return JSON.parse(localStorage.getItem(key))
    }catch{
        return null
    }
}

function writeStorage(key, value){
    try{
        localStorage.setItem(key, JSON.stringify(value))
    }catch{
        // Navegador sem armazenamento: o site funciona, só não lembra de nada na próxima visita
    }
}

/** Avisos para leitor de tela **/

function announce(text){
    // Com o carrinho aberto, o leitor de tela só lê o que está dentro dele
    const place = cartModal.open ? cartModal : document.body
    if(announcer.parentElement !== place) place.append(announcer)

    announcer.textContent = ""
    setTimeout(() => { announcer.textContent = text }, 100)
}

/** Horário de atendimento (o horário fica no index.html, em "store-hours") **/

const [opensAt, closesAt] = [...storeHours.querySelectorAll("time")].map((time) => {
    const [hours, minutes] = time.dateTime.split(":").map(Number)
    return hours * 60 + minutes
})

// Vale o relógio de Atibaia, mesmo que o aparelho do cliente esteja em outro fuso
const storeClock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
})

// Os dias andam pelo site escritos como "2026-12-24", que dá para comparar direto
function addDays(day, amount){
    const date = new Date(`${day}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + amount)
    return date.toISOString().slice(0, 10)
}

function getStoreStatus(now = new Date()){
    const parts = Object.fromEntries(storeClock.formatToParts(now).map(({ type, value }) => [type, value]))
    const minutes = Number(parts.hour) * 60 + Number(parts.minute)
    const today = `${parts.year}-${parts.month}-${parts.day}`

    return {
        isOpen: minutes >= opensAt && minutes < closesAt,
        opensToday: minutes < opensAt,
        today,
        // Depois de fechar, o pedido só sai amanhã
        firstDay: minutes < closesAt ? today : addDays(today, 1),
    }
}

function formatHour(totalMinutes){
    const minutes = totalMinutes % 60
    return `${Math.floor(totalMinutes / 60)}h${minutes ? String(minutes).padStart(2, "0") : ""}`
}

let wasOpen = null

function updateStoreStatus(){
    const { isOpen, opensToday } = getStoreStatus()
    const nextOpening = `${opensToday ? "hoje" : "amanhã"} às ${formatHour(opensAt)}`

    // Abriu ou fechou com a página na tela
    if(wasOpen !== null && wasOpen !== isOpen){
        announce(isOpen ? "Abrimos! Você já pode enviar o pedido." : "Fechamos agora. O seu carrinho fica salvo.")
    }
    wasOpen = isOpen

    storeStatus.hidden = false
    storeStatus.textContent = isOpen ? `Aberto até ${formatHour(closesAt)}` : `Fechado, abre às ${formatHour(opensAt)}`
    document.documentElement.classList.toggle("is-closed", !isOpen)

    closedNote.hidden = isOpen
    closedNote.textContent = `Fechado agora, abrimos ${nextOpening}. Já dá para montar o carrinho, ele fica salvo até lá.`

    closedWarn.hidden = isOpen
    closedWarn.textContent = `Estamos fechados agora. Abrimos ${nextOpening} e o seu carrinho fica salvo até lá.`

    checkoutLabel.textContent = isOpen ? sendLabel : `Envio liberado ${nextOpening}`
    resendBtn.hidden = !isOpen
    updateDays()
    updateOrderLink(isOpen)
}

function showStoreHours(){
    storeHours.querySelectorAll("time").forEach((time, index) => {
        time.textContent = formatHour([opensAt, closesAt][index])
    })
    footerHours.textContent = storeHours.textContent
}

// Confere o horário a cada virada de minuto e quando o cliente volta para a página
function watchStoreStatus(){
    updateStoreStatus()
    setTimeout(watchStoreStatus, 60000 - Date.now() % 60000)
}

document.addEventListener("visibilitychange", () => {
    if(document.hidden) return

    updateStoreStatus()
    refreshMenu()
    deliverOrders()
})

/** Cardápio: o que está escrito no index.html, com as mudanças da Cris por cima **/

const catalog = new Map()
const flavorColors = new Map()
const newElements = new Map()
const newProductSections = { "Cocadas": "cocadas", "Festa": "festa", "Gelados": "gelados" }

const pageProducts = [...document.querySelectorAll("[data-product]")].map((element) => {
    const isMix = element.hasAttribute("data-mix")
    const photo = element.querySelector("img")
    const text = element.querySelector(".ingredients")
    const options = [...(isMix ? partyFlavors.querySelectorAll(".choice") : element.querySelectorAll(".flavors li"))]
    const product = {
        id: element.id,
        element,
        isMix,
        name: element.querySelector("h3").textContent.trim(),
        price: parsePrice(element.querySelector(".price").textContent),
        [text.hasAttribute("data-detail") ? "detail" : "ingredients"]: text.textContent.trim(),
        photoUrl: photo?.getAttribute("src"),
        photoText: photo?.alt,
        flavors: options.map((option) => option.textContent.trim()),
    }

    options.forEach((option, index) => {
        const flavor = product.flavors[index]
        flavorColors.set(`${product.id}|${flavor}`, option.style.cssText)
        if(!flavorColors.has(flavor)) flavorColors.set(flavor, option.style.cssText)
    })

    if(!product.price) console.error(`Preço de "${product.name}" não foi entendido. Escreva assim: R$ 14,00`)
    return product
})

// O sistema responde em português
const noChanges = { doces: [], fora: [] }

function isMenu(menu){
    return Array.isArray(menu?.doces) && Array.isArray(menu.fora) && menu.doces.every(({ id, nome, preco, sabores, em_falta }) =>
        id && nome && preco > 0 && Array.isArray(sabores) && Array.isArray(em_falta))
}

function readSystemProduct({ id, nome, preco, categoria, descricao, foto, sabores, em_falta, esgotado }){
    return {
        id,
        name: nome,
        price: preco,
        category: categoria,
        detail: descricao,
        flavors: sabores,
        missing: em_falta,
        isSoldOut: esgotado,
        ...(foto && { photoUrl: `${systemUrl}/api/foto?id=${encodeURIComponent(foto)}`, photoText: nome }),
    }
}

// doces: como a Cris deixou cada um. fora: o que ela tirou do site. Quem não está em nenhum fica como no index.html
function showMenu({ doces, fora }){
    const before = new Map(catalog)
    const updates = new Map(doces.map((doce) => [doce.id, readSystemProduct(doce)]))
    const products = pageProducts
        .filter(({ id, price }) => price && !fora.includes(id))
        .map((product) => ({ ...product, ...updates.get(product.id) }))

    pageProducts.forEach(({ id, element }) => {
        element.hidden = fora.includes(id)
        updates.delete(id)
    })

    // O que sobrou são doces que o index.html não tem. Sem foto, ainda não dá para mostrar
    const newProducts = [...updates.values()].filter(({ photoUrl }) => photoUrl)
    newProducts.forEach((product) => products.push({ ...product, element: getNewElement(product) }))
    newElements.forEach((element, id) => { element.hidden = !updates.has(id) })

    catalog.clear()
    products.forEach(showProduct)
    const lostFlavors = showPartyFlavors(products.filter(({ isMix }) => isMix))
    hideEmptySections()
    reviewCart(before, lostFlavors)
}

function getNewElement({ id, category }){
    if(!newElements.has(id)){
        const element = productTemplate.content.firstElementChild.cloneNode(true)
        const section = document.getElementById(newProductSections[category] || "doces")
        const place = section.querySelector(".wrap") || section

        if(!place.querySelector(".products")) place.insertAdjacentHTML("beforeend", '<div class="products"></div>')
        place.querySelector(".products").append(element)
        newElements.set(id, element)
    }

    return newElements.get(id)
}

function showProduct({ id, element, isMix, name, price, ingredients, detail, photoUrl, photoText, flavors, missing = [], isSoldOut = false }){
    const body = element.querySelector(".feature-head")?.parentElement || element
    const photo = element.querySelector("img")
    const sellsByFlavor = flavors.length > 0 && !isMix

    element.classList.toggle("is-sold-out", isSoldOut)
    element.querySelector("h3").textContent = name
    element.querySelector(".price").textContent = formatPrice(price)
    element.querySelector(".ingredients").textContent = [ingredients, detail].filter(Boolean).join(". ")

    if(photo && photo.getAttribute("src") !== photoUrl){
        photo.src = photoUrl
        photo.alt = photoText
    }

    body.querySelectorAll(":scope > .stepper, :scope > .sold-out").forEach((old) => old.remove())

    if(isSoldOut){
        body.append(createSoldOut())
    }else if(!sellsByFlavor){
        addToCatalog(id, { id, name, price, isMix }, body)
    }

    if(sellsByFlavor || body.querySelector(".flavors")){
        const list = getFlavorList(body)
        const items = sellsByFlavor && !isSoldOut ? flavors : []

        list.replaceChildren(...items.map((flavor) => {
            const item = document.createElement("li")
            item.textContent = flavor
            item.style.cssText = getFlavorColor(flavor, id)

            if(missing.includes(flavor)){
                item.append(createSoldOut())
            }else{
                addToCatalog(`${id}|${flavor}`, { id, name, flavor, price }, item)
            }

            return item
        }))
        list.hidden = items.length === 0
        list.previousElementSibling.hidden = list.hidden
    }
}

function getFlavorList(body){
    if(!body.querySelector(".flavors")){
        body.insertAdjacentHTML("beforeend", '<p class="flavors-label">Escolha os sabores</p><ul class="flavors"></ul>')
    }

    return body.querySelector(".flavors")
}

// Sabor novo com nome conhecido ganha a mesma cor; os outros, um tom de coco
function getFlavorColor(flavor, id){
    return flavorColors.get(`${id}|${flavor}`) || flavorColors.get(flavor) || "--c1:#EAD9C8"
}

function createSoldOut(){
    const label = document.createElement("span")
    label.className = "sold-out"
    label.textContent = "Esgotado"
    return label
}

// As caixas dividem a mesma lista de sabores. Devolve os que estavam marcados e acabaram
function showPartyFlavors(boxes){
    const checked = getPartyFlavors()
    const missing = boxes.flatMap((box) => box.missing || [])
    const flavors = [...new Set(boxes.flatMap((box) => box.flavors))]
    const isForSale = (flavor) => flavors.includes(flavor) && !missing.includes(flavor)

    partyFlavors.querySelectorAll(".choice").forEach((choice) => choice.remove())
    partyFlavors.append(...flavors.map((flavor) => {
        const choice = document.createElement("label")
        const input = document.createElement("input")

        input.type = "checkbox"
        input.value = flavor
        input.disabled = !isForSale(flavor)
        input.checked = !input.disabled && checked.includes(flavor)

        choice.className = "choice"
        choice.style.cssText = getFlavorColor(flavor)
        choice.append(input, input.disabled ? `${flavor}, acabou` : flavor)
        return choice
    }))
    partyFlavors.hidden = flavors.length === 0
    party.hidden = boxes.length === 0

    return checked.filter((flavor) => !isForSale(flavor))
}

function hideEmptySections(){
    document.querySelectorAll(".menu-section").forEach((section) => {
        section.hidden = !section.querySelector("[data-product]:not([hidden])")
        document.querySelector(`.strip[href="#${section.id}"]`).hidden = section.hidden
    })
}

// Tira do carrinho o que acabou e conta para o cliente o que mudou desde que ele escolheu
function reviewCart(before, lostFlavors){
    const gone = new Set()
    const newPrices = new Set()
    let hasMix = false

    Object.keys(cart).forEach((key) => {
        const item = catalog.get(key)
        const { name, flavor, price } = before.get(key)
        hasMix = hasMix || Boolean(item?.isMix)

        if(!item){
            delete cart[key]
            gone.add(flavor ? `${name} (${flavor})` : name)
        }else if(item.price !== price){
            newPrices.add(`${item.name} agora custa ${formatPrice(item.price)}`)
        }
    })

    const notes = [
        gone.size > 0 && `Acabou e saiu do seu carrinho: ${[...gone].join(", ")}.`,
        hasMix && lostFlavors.length > 0 && `Acabou este sabor da caixa para festa: ${lostFlavors.join(", ")}.`,
        newPrices.size > 0 && `Mudou de preço: ${[...newPrices].join(", ")}.`,
    ].filter(Boolean)

    if(notes.length > 0){
        cartNote.textContent = notes.join("\n")
        cartNote.hidden = false
        announce(cartNote.textContent)
    }

    // As linhas do carrinho são refeitas com o nome e o preço de agora
    cartLines.forEach((line) => line.remove())
    cartLines.clear()
}

/** Mudanças que a Cris faz no sistema: a última resposta fica salva e já aparece na próxima visita **/

const savedMenu = readStorage(MENU_KEY)
let lastMenu = isMenu(savedMenu) ? savedMenu : noChanges
let menuCheckedAt = 0

async function refreshMenu(){
    // Quem acabou de mandar o pedido ainda está vendo o que mandou
    const isSent = cartModal.open && getView() === "sent"
    if(isSent || Date.now() - menuCheckedAt < MENU_INTERVAL) return
    menuCheckedAt = Date.now()

    try{
        const response = await fetch(`${systemUrl}/api/cardapio`, { credentials: "omit" })
        if(!response.ok) return

        const menu = await response.json()
        if(!isMenu(menu) || JSON.stringify(menu) === JSON.stringify(lastMenu)) return

        const focused = document.activeElement?.closest(".stepper")
        const place = focused?.closest("dialog, main")

        showMenu(menu)
        updateCart()
        lastMenu = menu
        writeStorage(MENU_KEY, menu)

        if(focused) place.querySelector(`.stepper[data-key="${CSS.escape(focused.dataset.key)}"] [data-step="1"]`)?.focus({ preventScroll: true })
    }catch{
        // Sem internet ou sistema fora do ar: vale a última resposta
    }
}

function addToCatalog(key, item, place){
    catalog.set(key, item)
    place.append(createStepper(key))
}

function createIcon(name){
    return `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"/></svg>`
}

function createStepper(key){
    const { name, flavor } = catalog.get(key)
    const label = flavor ? `${name}, ${flavor}` : name
    const stepper = document.createElement("div")

    stepper.className = "stepper"
    stepper.dataset.key = key
    stepper.innerHTML = `
        <button type="button" class="stepper-btn" data-step="-1" hidden>${createIcon("minus")}</button>
        <span class="stepper-count" aria-hidden="true"></span>
        <button type="button" class="stepper-btn" data-step="1">${createIcon("plus")}</button>
    `
    stepper.querySelector('[data-step="-1"]').setAttribute("aria-label", `Tirar 1 ${label}`)
    stepper.querySelector('[data-step="1"]').setAttribute("aria-label", `Adicionar 1 ${label}`)

    return stepper
}

/** Carrinho: { "id-do-doce|Sabor": quantidade } **/

let cart = {}
let order = null // o número do pedido vale enquanto o carrinho existir
const cartLines = new Map()

document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step]")
    if(!button) return

    const stepper = button.closest(".stepper")
    changeQuantity(stepper.dataset.key, Number(button.dataset.step))

    // O botão usado pode sumir (de 1 para 0): o foco vai para o vizinho, e não para o topo da página
    if(!stepper.isConnected){
        cartTitle.focus()
    }else if(button.hidden){
        stepper.querySelector('[data-step="1"]').focus({ preventScroll: true })
    }
})

function changeQuantity(key, step){
    const quantity = Math.min((cart[key] || 0) + step, MAX_QUANTITY)
    const { name, flavor } = catalog.get(key)

    if(quantity > 0){
        cart[key] = quantity
    }else{
        delete cart[key]
    }

    updateCart()
    announce(`${flavor ? `${name}, ${flavor}` : name}: ${Math.max(quantity, 0)} no carrinho. Total ${formatPrice(getTotal())}.`)
}

function getTotal(){
    return Object.entries(cart).reduce((total, [key, quantity]) => total + catalog.get(key).price * quantity, 0)
}

function getPartyFlavors(){
    return [...partyFlavors.querySelectorAll("input:checked")].map((input) => input.value)
}

function getFlavorText({ flavor, isMix }){
    if(!isMix) return flavor || ""
    return getPartyFlavors().join(", ") || "sabores a combinar"
}

function updateCart(){
    const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0)
    const total = formatPrice(getTotal())

    updateCartLines()
    document.querySelectorAll(".stepper").forEach(updateStepper)

    cartCounter.textContent = `${count} ${count === 1 ? "item" : "itens"}`
    cartBarTotal.textContent = total
    cartTotal.textContent = total
    cartBar.classList.toggle("is-visible", count > 0 || !cartNote.hidden)

    if(count === 0){
        order = null
        showView("empty")
    }else{
        order = order || createOrder()
        if(getView() === "empty") showView("cart")
    }

    updateOrderLink()
    saveCart()
}

function createOrder(){
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, "0")).join("")
    return { id, number: String(1000 + parseInt(id.slice(0, 8), 16) % 9000) }
}

function updateStepper(stepper){
    const quantity = cart[stepper.dataset.key] || 0

    stepper.classList.toggle("is-active", quantity > 0)
    stepper.querySelector(".stepper-count").textContent = quantity
    stepper.querySelector('[data-step="-1"]').hidden = quantity === 0
}

function updateCartLines(){
    cartLines.forEach((line, key) => {
        if(cart[key]) return
        line.remove()
        cartLines.delete(key)
    })

    Object.entries(cart).forEach(([key, quantity]) => {
        const item = catalog.get(key)
        const line = cartLines.get(key) || createCartLine(key, item)
        const flavor = getFlavorText(item)
        const unitPrice = quantity > 1 ? `${formatPrice(item.price)} cada` : ""

        line.querySelector(".cart-line-detail").textContent = [flavor, unitPrice].filter(Boolean).join(" · ")
        line.querySelector(".cart-line-total").textContent = formatPrice(item.price * quantity)
    })
}

function createCartLine(key, item){
    const line = document.createElement("li")

    line.className = "cart-line"
    line.innerHTML = `
        <p class="cart-line-name"></p>
        <p class="cart-line-total"></p>
        <p class="cart-line-detail"></p>
    `
    line.querySelector(".cart-line-name").textContent = item.name
    line.append(createStepper(key))

    cartLines.set(key, line)
    cartItemsContainer.append(line)

    return line
}

/** Janela do carrinho **/

function showView(name){
    cartModal.querySelectorAll("[data-view]").forEach((view) => {
        view.hidden = view.dataset.view !== name
    })
}

function getView(){
    return cartModal.querySelector("[data-view]:not([hidden])").dataset.view
}

cartBtn.addEventListener("click", () => {
    updateStoreStatus()
    refreshMenu()
    showView(order ? "cart" : "empty")
    cartModal.showModal()
    cartTitle.focus()
})

closeModalBtn.addEventListener("click", () => cartModal.close())

cartModal.addEventListener("close", () => {
    cartNote.hidden = true
    updateCart()
})

cartModal.addEventListener("click", (event) => {
    // Um toque fora da janela cai no próprio <dialog>
    if(event.target === cartModal || event.target.closest("[data-close]")){
        cartModal.close()
    }
})

/** Nome, dia, entrega, pagamento e observações **/

let day = ""
let shownDays = ""

function getChoice(group){
    return group.querySelector("input:checked")?.value || ""
}

function getCustomer(){
    return customerInput.value.trim().replace(/\s+/g, " ")
}

function readDay(){
    const { today } = getStoreStatus()
    const choice = getChoice(dayChoices)

    if(choice === "today") return today
    if(choice === "tomorrow") return addDays(today, 1)
    return dateInput.value
}

function isDayValid(){
    return day >= dateInput.min && day <= dateInput.max
}

// Os botões seguem o calendário: o "amanhã" escolhido ontem já é "hoje", e depois de fechar não dá mais para hoje
function updateDays(){
    const { today, firstDay } = getStoreStatus()
    if(shownDays === today + firstDay) return
    shownDays = today + firstDay

    dayChoices.querySelector('[value="today"]').parentElement.hidden = firstDay > today
    dateInput.min = firstDay
    dateInput.max = addDays(firstDay, 365)
    if(!day) return

    if(!isDayValid()) day = ""
    const choice = { "": "", [today]: "today", [addDays(today, 1)]: "tomorrow" }[day] ?? "other"

    dayChoices.querySelectorAll("input").forEach((input) => { input.checked = input.value === choice })
    dateInput.value = choice === "other" ? day : ""
    updateFields()
}

const requiredFields = [
    { warn: customerWarn, isFilled: getCustomer, getInput: () => customerInput },
    { warn: dayWarn, isFilled: isDayValid, getInput: () => dateField.hidden ? dayChoices.querySelector("label:not([hidden]) input") : dateInput },
    { warn: deliveryWarn, isFilled: () => getChoice(deliveryChoices), getInput: () => deliveryChoices.querySelector("input") },
    { warn: paymentWarn, isFilled: () => getChoice(payment), getInput: () => payment.querySelector("input") },
]

function updateFields(){
    changeField.hidden = getChoice(payment) !== "Dinheiro"
    dateField.hidden = getChoice(dayChoices) !== "other"

    requiredFields.forEach(({ warn, isFilled }) => {
        if(isFilled()) warn.hidden = true
    })
}

// Mostra o que falta e leva até o primeiro
function checkFields(){
    const missing = requiredFields.filter(({ isFilled }) => !isFilled())

    missing.forEach(({ warn }) => { warn.hidden = false })
    if(missing.length > 0){
        missing[0].getInput().focus()
        missing[0].warn.scrollIntoView({ block: "nearest" })
    }

    return missing.length === 0
}

;["input", "change"].forEach((type) => cartModal.addEventListener(type, () => {
    day = readDay()
    updateFields()
    updateOrderLink()
    saveCart()
}))

partyFlavors.addEventListener("change", updateCart)

/** Pedido no WhatsApp **/

function getPaymentText(){
    const method = getChoice(payment)
    const change = changeInput.value.trim()

    if(method !== "Dinheiro" || !change) return method

    const value = parsePrice(change)
    return `${method}, troco para ${value ? formatPrice(value) : change}`
}

function getDayText(){
    if(!day) return ""
    const weekday = new Date(`${day}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" })
    return `${weekday}, ${day.split("-").reverse().join("/")}`
}

function getOrderMessage(){
    const items = Object.entries(cart).map(([key, quantity]) => {
        const item = catalog.get(key)
        const flavor = getFlavorText(item)
        return `${quantity}x ${item.name}${flavor ? ` (${flavor})` : ""}: ${formatPrice(item.price * quantity)}`
    })
    const notes = notesInput.value.trim()

    return [
        `*Pedido ${order.number} pelo cardápio*`,
        `Nome: ${getCustomer()}`,
        `Dia: ${getDayText()}`,
        getChoice(deliveryChoices) === "entrega" ? "Entrega: a combinar" : "Retirada: vou buscar",
        "",
        ...items,
        "",
        `*Total: ${formatPrice(getTotal())}*`,
        `Pagamento: ${getPaymentText()}`,
        ...(notes ? [`Observações: ${notes}`] : []),
    ].join("\n")
}

// Fora do horário o botão fica sem link, então o pedido não tem como sair
function updateOrderLink(isOpen = getStoreStatus().isOpen){
    if(isOpen && order){
        checkoutBtn.href = `${whatsappUrl}&text=${encodeURIComponent(getOrderMessage())}`
        checkoutBtn.removeAttribute("role")
        checkoutBtn.removeAttribute("aria-disabled")
    }else{
        checkoutBtn.removeAttribute("href")
        checkoutBtn.setAttribute("role", "link")
        checkoutBtn.setAttribute("aria-disabled", "true")
    }
}

checkoutBtn.addEventListener("click", (event) => {
    updateStoreStatus()

    if(!getStoreStatus().isOpen || !checkFields()){
        event.preventDefault()
        return
    }

    sendOrder()

    // O carrinho só é esvaziado quando o cliente confirma que enviou a mensagem
    resendBtn.href = checkoutBtn.href
    orderNumber.textContent = order.number
    setTimeout(() => showView("sent"), 400)
})

resendBtn.addEventListener("click", () => sendOrder())

backToCartBtn.addEventListener("click", () => {
    showView("cart")
    refreshMenu()
})

clearCartBtn.addEventListener("click", () => {
    cart = {}
    day = ""
    notesInput.value = ""
    changeInput.value = ""
    dateInput.value = ""
    document.querySelectorAll(".choice input").forEach((input) => { input.checked = false })
    updateFields()
    updateCart()
    cartModal.close()
    announce("Carrinho esvaziado.")
})

/** Pedido no sistema da Cris: vai junto com a mensagem, e o WhatsApp nunca espera por ele **/

// { número do pedido: o que falta entregar }. Sem internet, fica guardado e vai quando ela voltar
const outbox = Object.fromEntries(
    Object.entries(readStorage(OUTBOX_KEY) || {}).filter(([, entry]) => Date.now() - entry?.savedAt < STORAGE_TIME)
)
let delivery = Promise.resolve()

function sendOrder(){
    outbox[order.id] = {
        savedAt: Date.now(),
        body: JSON.stringify({
            id: order.id,
            numero: order.number,
            nome: getCustomer(),
            dia: day,
            modo: getChoice(deliveryChoices),
            itens: Object.entries(cart).map(([key, quantity]) => {
                const item = catalog.get(key)
                return { produto_id: item.id, nome: item.name, sabores: getFlavorText(item), quantidade: quantity, preco: item.price }
            }),
            pagamento: getPaymentText(),
            obs: notesInput.value.trim(),
        }),
    }
    writeStorage(OUTBOX_KEY, outbox)
    deliverOrders()
}

// Um de cada vez, para uma versão antiga do pedido não chegar depois da nova
function deliverOrders(){
    delivery = delivery.then(async () => {
        for(const [id, entry] of Object.entries(outbox)){
            if(!await deliverOrder(entry.body) || outbox[id] !== entry) continue
            delete outbox[id]
            writeStorage(OUTBOX_KEY, outbox)
        }
    })
}

async function deliverOrder(body){
    try{
        const response = await fetch(`${systemUrl}/api/pedido`, { method: "POST", body, keepalive: true, credentials: "omit" })
        // Pedido que o sistema recusou não adianta mandar de novo
        return response.status < 500 && response.status !== 429
    }catch{
        return false
    }
}

window.addEventListener("online", () => {
    refreshMenu()
    deliverOrders()
})

/** Carrinho salvo no aparelho do cliente **/

function saveCart(){
    writeStorage(CART_KEY, {
        cart,
        order,
        customer: customerInput.value,
        day,
        delivery: getChoice(deliveryChoices),
        flavors: getPartyFlavors(),
        payment: getChoice(payment),
        change: changeInput.value,
        notes: notesInput.value,
        savedAt: Date.now(),
    })
}

function loadCart(){
    const saved = readStorage(CART_KEY)
    if(!saved || Date.now() - saved.savedAt > STORAGE_TIME) return

    // Doce ou sabor que saiu do cardápio também sai do carrinho
    Object.entries(saved.cart || {}).forEach(([key, quantity]) => {
        if(catalog.has(key) && Number.isInteger(quantity) && quantity > 0){
            cart[key] = Math.min(quantity, MAX_QUANTITY)
        }
    })

    partyFlavors.querySelectorAll("input").forEach((input) => {
        input.checked = !input.disabled && (saved.flavors || []).includes(input.value)
    })
    deliveryChoices.querySelectorAll("input").forEach((input) => {
        input.checked = input.value === saved.delivery
    })
    payment.querySelectorAll("input").forEach((input) => {
        input.checked = input.value === saved.payment
    })
    order = saved.order || null
    day = saved.day || ""
    customerInput.value = saved.customer || ""
    changeInput.value = saved.change || ""
    notesInput.value = saved.notes || ""
}

/** Dados para o Google mostrar endereço, telefone e horário **/

function addStructuredData(){
    const [opens, closes] = [...storeHours.querySelectorAll("time")].map((time) => time.dateTime)
    const [street, number, city] = storeAddress.textContent.split(",").map((part) => part.trim())
    const [locality, region] = city.split(/\s+-\s+/)
    const script = document.createElement("script")

    script.type = "application/ld+json"
    script.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Bakery",
        name: "Cocada da Cris",
        url: document.querySelector('link[rel="canonical"]').href,
        image: document.querySelector('meta[property="og:image"]').content,
        telephone: `+${new URL(storePhone.href).pathname.slice(1)}`,
        address: {
            "@type": "PostalAddress",
            streetAddress: `${street}, ${number}`,
            addressLocality: locality,
            addressRegion: region,
            addressCountry: "BR",
        },
        openingHoursSpecification: {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
            opens,
            closes,
        },
    })
    document.head.append(script)
}

showMenu(lastMenu)
loadCart()
updateCart()
updateFields()
showStoreHours()
watchStoreStatus()
addStructuredData()
refreshMenu()
deliverOrders()
