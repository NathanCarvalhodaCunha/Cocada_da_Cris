const announcer = document.getElementById("announcer")
const storeStatus = document.getElementById("store-status")
const storeHours = document.getElementById("store-hours")
const storeAddress = document.getElementById("store-address")
const storePhone = document.getElementById("store-phone")
const footerHours = document.getElementById("footer-hours")
const closedNote = document.getElementById("closed-note")
const closedWarn = document.getElementById("closed-warn")
const partyFlavors = document.getElementById("party-flavors")
const cartBar = document.getElementById("cart-bar")
const cartBtn = document.getElementById("cart-btn")
const cartCounter = document.getElementById("cart-count")
const cartBarTotal = document.getElementById("cart-bar-total")
const cartModal = document.getElementById("cart-modal")
const cartTitle = document.getElementById("cart-title")
const closeModalBtn = document.getElementById("close-modal-btn")
const cartItemsContainer = document.getElementById("cart-items")
const cartTotal = document.getElementById("cart-total")
const payment = document.getElementById("payment")
const paymentWarn = document.getElementById("payment-warn")
const changeField = document.getElementById("change-field")
const changeInput = document.getElementById("change")
const notesInput = document.getElementById("notes")
const checkoutBtn = document.getElementById("checkout-btn")
const checkoutLabel = document.getElementById("checkout-label")
const resendBtn = document.getElementById("resend-btn")
const clearCartBtn = document.getElementById("clear-cart-btn")
const backToCartBtn = document.getElementById("back-to-cart-btn")

const MAX_QUANTITY = 99
const STORAGE_KEY = "cocada-da-cris-carrinho"
const STORAGE_TIME = 48 * 60 * 60 * 1000 // o carrinho fica salvo por 48 horas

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
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
})

function getStoreStatus(now = new Date()){
    const parts = storeClock.formatToParts(now)
    const read = (type) => Number(parts.find((part) => part.type === type).value)
    const minutes = read("hour") * 60 + read("minute")

    return {
        isOpen: minutes >= opensAt && minutes < closesAt,
        opensToday: minutes < opensAt,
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
    if(!document.hidden) updateStoreStatus()
})

/** Cardápio: nome, sabor e preço são lidos do próprio index.html **/

const catalog = new Map()

function readMenu(){
    document.querySelectorAll("[data-product]").forEach((product) => {
        const name = product.querySelector("h3").textContent.trim()
        const price = parsePrice(product.querySelector(".price").textContent)
        const isMix = product.hasAttribute("data-mix")
        const flavors = product.querySelectorAll(".flavors li")

        if(!price){
            console.error(`Preço de "${name}" não foi entendido. Escreva assim: R$ 14,00`)
            return
        }

        if(flavors.length === 0){
            addToCatalog(product.id, { name, price, isMix }, product)
        }

        flavors.forEach((item) => {
            const flavor = item.textContent.trim()
            addToCatalog(`${product.id}|${flavor}`, { name, flavor, price }, item)
        })
    })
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
    cartBar.classList.toggle("is-visible", count > 0)

    showView(count > 0 ? "cart" : "empty")
    updateOrderLink()
    saveCart()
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

cartBtn.addEventListener("click", () => {
    updateStoreStatus()
    showView("cart")
    cartModal.showModal()
    cartTitle.focus()
})

closeModalBtn.addEventListener("click", () => cartModal.close())

cartModal.addEventListener("click", (event) => {
    // Um toque fora da janela cai no próprio <dialog>
    if(event.target === cartModal || event.target.closest("[data-close]")){
        cartModal.close()
    }
})

/** Pagamento e observações **/

function getPayment(){
    return payment.querySelector("input:checked")?.value || ""
}

function updatePayment(){
    const method = getPayment()

    changeField.hidden = method !== "Dinheiro"
    if(method) paymentWarn.hidden = true
}

payment.addEventListener("change", () => {
    updatePayment()
    updateOrderLink()
    saveCart()
})

partyFlavors.addEventListener("change", updateCart)

;[changeInput, notesInput].forEach((field) => {
    field.addEventListener("input", () => {
        updateOrderLink()
        saveCart()
    })
})

/** Pedido no WhatsApp **/

function getPaymentText(){
    const method = getPayment()
    const change = changeInput.value.trim()

    if(method !== "Dinheiro" || !change) return method

    const value = parsePrice(change)
    return `${method}, troco para ${value ? formatPrice(value) : change}`
}

function getOrderMessage(){
    const items = Object.entries(cart).map(([key, quantity]) => {
        const item = catalog.get(key)
        const flavor = getFlavorText(item)
        return `${quantity}x ${item.name}${flavor ? ` (${flavor})` : ""}: ${formatPrice(item.price * quantity)}`
    })
    const notes = notesInput.value.trim()

    return [
        "*Pedido pelo cardápio*",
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
    if(isOpen){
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

    if(!getStoreStatus().isOpen){
        event.preventDefault()
        return
    }

    if(!getPayment()){
        event.preventDefault()
        paymentWarn.hidden = false
        payment.querySelector("input").focus()
        paymentWarn.scrollIntoView({ block: "nearest" })
        return
    }

    // O carrinho só é esvaziado quando o cliente confirma que enviou a mensagem
    resendBtn.href = checkoutBtn.href
    setTimeout(() => showView("sent"), 400)
})

backToCartBtn.addEventListener("click", () => showView("cart"))

clearCartBtn.addEventListener("click", () => {
    cart = {}
    notesInput.value = ""
    changeInput.value = ""
    document.querySelectorAll(".choice input").forEach((input) => { input.checked = false })
    updatePayment()
    updateCart()
    cartModal.close()
    announce("Carrinho esvaziado.")
})

/** Carrinho salvo no aparelho do cliente **/

function saveCart(){
    try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            cart,
            flavors: getPartyFlavors(),
            payment: getPayment(),
            change: changeInput.value,
            notes: notesInput.value,
            savedAt: Date.now(),
        }))
    }catch{
        // Navegador sem armazenamento: o site funciona, só não guarda o carrinho
    }
}

function loadCart(){
    let saved = null

    try{
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    }catch{
        return
    }

    if(!saved || Date.now() - saved.savedAt > STORAGE_TIME) return

    // Doce ou sabor que saiu do cardápio também sai do carrinho
    Object.entries(saved.cart || {}).forEach(([key, quantity]) => {
        if(catalog.has(key) && Number.isInteger(quantity) && quantity > 0){
            cart[key] = Math.min(quantity, MAX_QUANTITY)
        }
    })

    partyFlavors.querySelectorAll("input").forEach((input) => {
        input.checked = (saved.flavors || []).includes(input.value)
    })
    payment.querySelectorAll("input").forEach((input) => {
        input.checked = input.value === saved.payment
    })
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

readMenu()
loadCart()
updatePayment()
updateCart()
showStoreHours()
watchStoreStatus()
addStructuredData()
