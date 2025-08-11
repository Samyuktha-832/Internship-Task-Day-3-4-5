const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5500;

const CUSTOMERS_FILE = path.join(__dirname, 'data', 'customers.json');

// Ensure data directory and file exist
async function ensureDataFile() {
  const dir = path.dirname(CUSTOMERS_FILE);
  try {
    await fs.mkdir(dir, { recursive: true });
    try {
      await fs.access(CUSTOMERS_FILE);
    } catch {
      await fs.writeFile(CUSTOMERS_FILE, '[]');
    }
  } catch (err) {
    console.error('Error ensuring data file:', err);
  }
}

// Read customers
async function readCustomers() {
  try {
    const data = await fs.readFile(CUSTOMERS_FILE, 'utf-8');
    if (!data.trim()) return []; // if file is empty, return empty array
    return JSON.parse(data);
  } catch {
    return [];
  }
}


// Write customers
async function writeCustomers(customers) {
  try {
    await fs.mkdir(path.dirname(CUSTOMERS_FILE), { recursive: true });
    await fs.writeFile(CUSTOMERS_FILE, JSON.stringify(customers, null, 2));
  } catch (err) {
    console.error('Error writing customers:', err);
  }
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Get all customers
app.get('/api/customers', async (req, res) => {
  res.json(await readCustomers());
});

// Add new customer
app.post('/api/customers', async (req, res) => {
  const { name, email, phone } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

  const customers = await readCustomers();
  const newCustomer = {
    id: Date.now(),
    name: String(name).trim(),
    email: String(email).trim(),
    phone: String(phone || '').trim(),
    createdAt: new Date().toISOString()
  };
  customers.push(newCustomer);
  await writeCustomers(customers);
  res.status(201).json(newCustomer);
});

// Update customer
app.put('/api/customers/:id', async (req, res) => {
  const id = Number(req.params.id);
  const customers = await readCustomers();
  const idx = customers.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  customers[idx] = { ...customers[idx], ...req.body, id };
  await writeCustomers(customers);
  res.json(customers[idx]);
});

// Delete customer
app.delete('/api/customers/:id', async (req, res) => {
  const id = Number(req.params.id);
  let customers = await readCustomers();
  const before = customers.length;
  customers = customers.filter(c => c.id !== id);
  if (customers.length === before) return res.status(404).json({ error: 'Not found' });

  await writeCustomers(customers);
  res.json({ success: true });
});

ensureDataFile().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
});
