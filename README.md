# Cocada da Cris

![GitHub repo size](https://img.shields.io/github/repo-size/NathanCarvalhodaCunha/Cocada_da_Cris?style=for-the-badge)
![GitHub language count](https://img.shields.io/github/languages/count/NathanCarvalhodaCunha/Cocada_da_Cris?style=for-the-badge)
![GitHub forks](https://img.shields.io/github/forks/NathanCarvalhodaCunha/Cocada_da_Cris?style=for-the-badge)
![GitHub open issues](https://img.shields.io/github/issues/NathanCarvalhodaCunha/Cocada_da_Cris?style=for-the-badge)
![GitHub open pull requests](https://img.shields.io/github/issues-pr/NathanCarvalhodaCunha/Cocada_da_Cris?style=for-the-badge)

<img src=".github/preview.png" alt="The online menu on a computer, next to a phone where the family's management system shows an order that just came in">

> Online menu and ordering page for Cocada da Cris, my family's coconut sweets business. Customers add sweets to a cart and send the order straight to WhatsApp, and it also shows up in the management system the family uses.

## ✅ Features

- [x] Menu with photos, ingredients, flavors and prices
- [x] Flavors chosen one by one, including the mix for party boxes
- [x] Shopping cart with quantities, item removal and running total, saved on the device for 48 hours
- [x] Name, day, pickup or delivery to arrange, and payment method asked before checkout
- [x] Order sent to WhatsApp with its number, name, day, items, flavors, quantities, prices, total, payment method and notes
- [x] Open/closed badge based on opening hours (8 AM to 8 PM, every day, São Paulo time)
- [x] Orders blocked when closed and unlocked at opening time, even with the page already open
- [x] Responsive layout with Tailwind CSS: the cart slides up on phones and in from the side on larger screens
- [x] Works with the keyboard and respects the reduced motion setting

**Connected to the management system** (a separate project, with private code)

- [x] Prices, flavors, photos, new sweets and what is sold out follow what the family sets in the system
- [x] The order also reaches the system, where it waits to be accepted. Without internet, it is kept and delivered later
- [x] If something in the cart sells out or changes price, the customer is told before ordering
- [x] If the system does not answer, the page works the same with the last prices it knows

<img src=".github/ligacao.png" alt="Four phones: the order form on the menu, the same order waiting in the system, a flavor marked as sold out in the system and the same flavor sold out on the menu">

## 🛠 Technologies

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

## 💻 Prerequisites

Before you begin, make sure you have:

- A modern web browser (Chrome, Firefox, Edge or Safari)
- [Git](https://git-scm.com/) installed
- [Node.js](https://nodejs.org/) and npm (only to rebuild the Tailwind CSS)

## 🚀 Installing Cocada da Cris

To install Cocada da Cris, follow these steps:

Linux and macOS:

```bash
git clone https://github.com/NathanCarvalhodaCunha/Cocada_da_Cris.git
cd Cocada_da_Cris
npm install
```

Windows:

```powershell
git clone https://github.com/NathanCarvalhodaCunha/Cocada_da_Cris.git
cd Cocada_da_Cris
npm install
```

## ☕ Using Cocada da Cris

To use Cocada da Cris, follow these steps:

Open `index.html` in your browser.

Prices, flavors, sold-out sweets and new sweets are changed in the management system, and the page follows. What is written in `index.html` is what shows while the system does not answer, each in a single place:

| To change | Edit in `index.html` |
| --- | --- |
| Opening hours | The two `datetime` values in `store-hours`. The badge, the footer and the order lock follow them |
| A price | The price text, such as `R$ 14,00`. The cart and the order use the same value |
| A flavor | The `<li>` items in the `flavors` list |
| A sweet | Copy an `<article class="product">` block and change its `id`, photo and text |

On `localhost`, the page looks for the system on port 5190. The published system only takes orders from the published menu.

If you change styles or class names, rebuild the CSS with:

```bash
npm run css
```

This writes the minified `CSS/output.css`. To rebuild on every save while you work, run `npm run cocada`, which starts the Tailwind CLI in watch mode.

Every push to `main` is published by Vercel.

## 📁 Project structure

```
├── index.html            # menu, prices and opening hours
├── manifest.webmanifest  # name and icons for the home screen
├── CSS/
│   ├── style.css         # Tailwind source
│   └── output.css        # compiled CSS
├── JS/script.js          # cart, WhatsApp order, opening hours and the connection to the system
├── Imagens/              # original photos
│   └── site/             # optimized photos used by the page
└── tailwind.config.js
```

## 📫 Contributing to Cocada da Cris

To contribute to Cocada da Cris, follow these steps:

1. Fork this repository.
2. Create a branch: `git checkout -b <branch_name>`.
3. Make your changes and commit them: `git commit -m '<commit_message>'`
4. Push to the original branch: `git push origin <branch_name>`
5. Create the pull request.

Alternatively, see the GitHub documentation on [creating a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request).

## 🤝 Contributors

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/NathanCarvalhodaCunha" title="Nathan Carvalho da Cunha on GitHub">
        <img src="https://github.com/NathanCarvalhodaCunha.png" width="100" alt="Nathan Carvalho da Cunha's GitHub photo"/><br>
        <sub>
          <b>Nathan Carvalho da Cunha</b>
        </sub>
      </a>
    </td>
  </tr>
</table>
