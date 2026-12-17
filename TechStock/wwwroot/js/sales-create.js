// The product list comes from the server in the form's data-products attribute (JSON text)
const saleForm = /** @type {HTMLFormElement} */ (document.getElementById('saleForm'));
/** @type {{id: number, name: string, price: number, stock: number}[]} */
const products = JSON.parse(saleForm.dataset.products || '[]');

// Only used to show a preview: the server has the real rate and recalculates every amount
const TAX_RATE = 13;

// The lines already added to the sale; the table and the hidden inputs are drawn from this list
/** @type {{productId: number, name: string, price: number, quantity: number, discount: number}[]} */
let lines = [];

const productSearch = /** @type {HTMLInputElement} */ (document.getElementById('productSearch'));
const quantity = /** @type {HTMLInputElement} */ (document.getElementById('quantity'));
const discount = /** @type {HTMLInputElement} */ (document.getElementById('discount'));
const lineError = /** @type {HTMLElement} */ (document.getElementById('lineError'));
const linesBody = /** @type {HTMLElement} */ (document.getElementById('linesBody'));
const hiddenInputs = /** @type {HTMLElement} */ (document.getElementById('hiddenInputs'));

/** @param {string} message */
function showError(message) {
    lineError.textContent = message;
}

function clearPanel() {
    productSearch.value = '';
    quantity.value = '';
    discount.value = '';
    showError('');
}

/** @param {{productId: number, name: string, price: number, quantity: number, discount: number}} line */
function loadIntoPanel(line) {
    productSearch.value = line.name;
    quantity.value = String(line.quantity);
    discount.value = line.discount > 0 ? String(line.discount) : '';
    showError('');
}

function addLine() {
    // Only products that exist are accepted: the typed text must match one of them
    const typed = productSearch.value.trim().toLowerCase();
    const product = products.find(p => p.name.toLowerCase() === typed);

    if (!product) {
        showError('Pick a product from the list.');
        return;
    }

    const lineQuantity = parseInt(quantity.value, 10);
    // An empty discount box means no discount
    const lineDiscount = discount.value === '' ? 0 : parseFloat(discount.value);

    if (!Number.isInteger(lineQuantity) || lineQuantity < 1) {
        showError('Quantity must be a whole number of at least 1.');
        return;
    }

    if (lineQuantity > product.stock) {
        showError('Only ' + product.stock + ' in stock.');
        return;
    }

    // !(x >= 0) is also true when the box holds something that is not a number
    if (!(lineDiscount >= 0) || lineDiscount > lineQuantity * product.price) {
        showError('The discount must be between 0 and the line amount.');
        return;
    }

    // A product appears once; to change it, the line is edited instead
    if (lines.some(l => l.productId === product.id)) {
        showError('That product is already in the list. Edit it instead.');
        return;
    }

    lines.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: lineQuantity,
        discount: lineDiscount
    });

    clearPanel();
    render();
    productSearch.focus();
}

/**
 * @param {string | number} text
 * @param {string} [className]
 */
function cell(text, className) {
    const td = document.createElement('td');
    td.textContent = String(text);
    if (className) {
        td.className = className;
    }
    return td;
}

/**
 * @param {string} name
 * @param {string | number} value
 */
function addHidden(name, value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value);
    hiddenInputs.appendChild(input);
}

/**
 * @param {string} id
 * @param {number} value
 */
function setText(id, value) {
    const element = /** @type {HTMLElement} */ (document.getElementById(id));
    element.textContent = value.toFixed(2);
}

// Redraws the table and rebuilds the hidden inputs, so the indexes are always 0, 1, 2... with no gaps
function render() {
    linesBody.innerHTML = '';
    hiddenInputs.innerHTML = '';
    let subtotal = 0;
    let discountTotal = 0;
    let taxTotal = 0;

    if (lines.length === 0) {
        const row = document.createElement('tr');
        const empty = cell('No products added yet.', 'text-muted');
        empty.colSpan = 6;
        row.appendChild(empty);
        linesBody.appendChild(row);
    }

    lines.forEach((line, index) => {
        const gross = line.quantity * line.price;
        const net = gross - line.discount;

        subtotal += gross;
        discountTotal += line.discount;
        // Same idea as the server: the tax is rounded to 2 decimals on each line
        taxTotal += Math.round(net * TAX_RATE) / 100;

        const row = document.createElement('tr');

        const actions = document.createElement('td');
        actions.className = 'text-end';
        actions.innerHTML =
            `<button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-index="${index}">Edit</button>` +
            `<button type="button" class="btn btn-sm btn-outline-danger" data-action="remove" data-index="${index}">Remove</button>`;

        row.appendChild(cell(line.name));
        row.appendChild(cell(line.quantity, 'text-end'));
        row.appendChild(cell(line.price.toFixed(2), 'text-end'));
        row.appendChild(cell(line.discount.toFixed(2), 'text-end'));
        row.appendChild(cell(net.toFixed(2), 'text-end'));
        row.appendChild(actions);
        linesBody.appendChild(row);

        addHidden(`Lines[${index}].ProductId`, line.productId);
        addHidden(`Lines[${index}].Quantity`, line.quantity);
        addHidden(`Lines[${index}].DiscountAmount`, line.discount);
    });

    setText('subtotal', subtotal);
    setText('discountTotal', discountTotal);
    setText('taxTotal', taxTotal);
    setText('total', subtotal - discountTotal + taxTotal);
}

/** @type {HTMLElement} */ (document.getElementById('addLine')).addEventListener('click', addLine);

// Enter adds the line, instead of doing nothing
/** @type {HTMLElement} */ (document.getElementById('linePanel')).addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        addLine();
    }
});

linesBody.addEventListener('click', function (event) {
    const button = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (event.target).closest('button[data-action]'));
    if (!button) {
        return;
    }

    const index = parseInt(/** @type {string} */(button.dataset.index), 10);
    const removed = lines.splice(index, 1)[0];

    // Edit: the line leaves the list and its values go back to the panel
    if (button.dataset.action === 'edit') {
        loadIntoPanel(removed);
    }

    render();
});

saleForm.addEventListener('submit', function (event) {
    if (lines.length === 0) {
        event.preventDefault();
        showError('Add at least one product to the list.');
    }
});

render();
