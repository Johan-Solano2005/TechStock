// The product list comes from the server in the form's data-products attribute (JSON text)
const purchaseForm = /** @type {HTMLFormElement} */ (document.getElementById('purchaseForm'));
/** @type {any[]} */
const products = JSON.parse(purchaseForm.dataset.products || '[]');

// The lines already added to the purchase; the table and the hidden inputs are drawn from this list
/** @type {any[]} */
let lines = [];

const isNewBox = /** @type {HTMLInputElement} */ (document.getElementById('isNew'));
const existingFields = /** @type {HTMLElement} */ (document.getElementById('existingFields'));
const newFields = /** @type {HTMLElement} */ (document.getElementById('newFields'));
const productSearch = /** @type {HTMLInputElement} */ (document.getElementById('productSearch'));
const newName = /** @type {HTMLInputElement} */ (document.getElementById('newName'));
const newCategory = /** @type {HTMLInputElement} */ (document.getElementById('newCategory'));
const newPrice = /** @type {HTMLInputElement} */ (document.getElementById('newPrice'));
const quantity = /** @type {HTMLInputElement} */ (document.getElementById('quantity'));
const unitCost = /** @type {HTMLInputElement} */ (document.getElementById('unitCost'));
const lineError = /** @type {HTMLElement} */ (document.getElementById('lineError'));
const linesBody = /** @type {HTMLElement} */ (document.getElementById('linesBody'));
const hiddenInputs = /** @type {HTMLElement} */ (document.getElementById('hiddenInputs'));

/** @param {string} message */
function showError(message) {
    lineError.textContent = message;
}

/** @param {boolean} isNew */
function setMode(isNew) {
    existingFields.classList.toggle('d-none', isNew);
    newFields.classList.toggle('d-none', !isNew);
}

function clearPanel() {
    productSearch.value = '';
    newName.value = '';
    newCategory.value = '';
    newPrice.value = '';
    quantity.value = '';
    unitCost.value = '';
    showError('');
}

/** @param {any} line */
function loadIntoPanel(line) {
    isNewBox.checked = line.isNew;
    setMode(line.isNew);
    productSearch.value = line.isNew ? '' : line.name;
    newName.value = line.isNew ? line.name : '';
    newCategory.value = line.category;
    newPrice.value = line.isNew ? line.price : '';
    quantity.value = line.quantity;
    unitCost.value = line.unitCost;
    showError('');
}

function addLine() {
    const isNew = isNewBox.checked;
    /** @type {any} */
    const line = {
        isNew: isNew,
        productId: null,
        name: '',
        category: '',
        price: null,
        quantity: parseInt(quantity.value, 10),
        unitCost: parseFloat(unitCost.value)
    };

    if (isNew) {
        line.name = newName.value.trim();
        line.category = newCategory.value.trim();
        line.price = parseFloat(newPrice.value);

        if (!line.name || !line.category || !(line.price > 0)) {
            showError('A new product needs a name, a category and a sale price.');
            return;
        }
    } else {
        // Only products that exist are accepted: the typed text must match one of them
        const typed = productSearch.value.trim().toLowerCase();
        const product = products.find(p => p.name.toLowerCase() === typed);

        if (!product) {
            showError('Pick a product from the list.');
            return;
        }

        line.productId = product.id;
        line.name = product.name;
    }

    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
        showError('Quantity must be a whole number of at least 1.');
        return;
    }

    if (!(line.unitCost > 0)) {
        showError('Unit cost must be greater than 0.');
        return;
    }

    // A product appears once; to change it, the line is edited instead
    if (lines.some(l => l.name.toLowerCase() === line.name.toLowerCase())) {
        showError('That product is already in the list. Edit it instead.');
        return;
    }

    lines.push(line);
    clearPanel();
    render();
    (isNew ? newName : productSearch).focus();
}

/** @param {any} text @param {string} [className] */
function cell(text, className) {
    const td = document.createElement('td');
    td.textContent = text;
    if (className) {
        td.className = className;
    }
    return td;
}

/** @param {string} name @param {any} value */
function addHidden(name, value) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    hiddenInputs.appendChild(input);
}

// Redraws the table and rebuilds the hidden inputs, so the indexes are always 0, 1, 2... with no gaps
function render() {
    linesBody.innerHTML = '';
    hiddenInputs.innerHTML = '';
    let total = 0;

    if (lines.length === 0) {
        const row = document.createElement('tr');
        const empty = cell('No products added yet.', 'text-muted');
        empty.colSpan = 5;
        row.appendChild(empty);
        linesBody.appendChild(row);
    }

    lines.forEach((line, index) => {
        const subtotal = line.quantity * line.unitCost;
        total += subtotal;

        const row = document.createElement('tr');

        const nameCell = cell(line.name);
        if (line.isNew) {
            const badge = document.createElement('span');
            badge.className = 'badge bg-success ms-2';
            badge.textContent = 'new';
            nameCell.appendChild(badge);
        }

        const actions = document.createElement('td');
        actions.className = 'text-end';
        actions.innerHTML =
            `<button type="button" class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-index="${index}">Edit</button>` +
            `<button type="button" class="btn btn-sm btn-outline-danger" data-action="remove" data-index="${index}">Remove</button>`;

        row.appendChild(nameCell);
        row.appendChild(cell(line.quantity, 'text-end'));
        row.appendChild(cell(line.unitCost.toFixed(2), 'text-end'));
        row.appendChild(cell(subtotal.toFixed(2), 'text-end'));
        row.appendChild(actions);
        linesBody.appendChild(row);

        if (line.isNew) {
            addHidden(`Lines[${index}].NewProductName`, line.name);
            addHidden(`Lines[${index}].NewProductCategory`, line.category);
            addHidden(`Lines[${index}].NewProductPrice`, line.price);
        } else {
            addHidden(`Lines[${index}].ProductId`, line.productId);
        }
        addHidden(`Lines[${index}].Quantity`, line.quantity);
        addHidden(`Lines[${index}].UnitCost`, line.unitCost);
    });

    /** @type {HTMLElement} */ (document.getElementById('total')).textContent = total.toFixed(2);
}

isNewBox.addEventListener('change', () => setMode(isNewBox.checked));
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

/** @type {HTMLElement} */ (document.getElementById('purchaseForm')).addEventListener('submit', function (event) {
    if (lines.length === 0) {
        event.preventDefault();
        showError('Add at least one product to the list.');
    }
});

render();
