// server/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Stripe = require('stripe');

// Initialize Express app
const app = express();
const port = process.env.PORT || 3000;

// Debug: Check if we have the Stripe secret key (truncated for security)
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  console.error('ERROR: Stripe secret key is missing! Check your .env file.');
} else {
  console.log(`Stripe secret key found: ${stripeSecretKey.substring(0, 8)}...${stripeSecretKey.substring(stripeSecretKey.length - 4)}`);
}

// Initialize Stripe with secret key
const stripe = Stripe(stripeSecretKey);

// Middleware
app.use(express.json());

// Set up more detailed CORS configuration
const corsOptions = {
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173', 'http://127.0.0.1:3000'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};
app.use(cors(corsOptions));
console.log('CORS configured with origins:', corsOptions.origin);

// Add a pre-flight route for CORS
app.options('*', cors(corsOptions));

// Root route
app.get('/', (req, res) => {
  console.log('Root route hit');
  res.send('Xigrecorder server is running');
});

// Create Stripe Checkout Session
app.post('/api/create-checkout-session', async (req, res) => {
  console.log('→ Checkout session route hit');
  console.log('→ Request body:', req.body);
  
  try {
    // Get the price and product name from request (can be customized based on your needs)
    const { priceId, productName = 'Xigrecorder Premium' } = req.body;
    console.log(`→ Creating checkout session for: ${productName}`);
    
    // Create a Stripe Checkout Session
    console.log('→ About to call stripe.checkout.sessions.create()');
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: productName,
            },
            unit_amount: 999, // $9.99 in cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.SERVER_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.SERVER_URL}/cancel`,
    });

    console.log('→ Checkout session created successfully:', { 
      id: session.id, 
      url: session.url?.substring(0, 50) + '...' // Truncate URL for readability
    });

    // Return the session ID
    res.json({ id: session.id, url: session.url });
  } catch (error) {
    console.error('❌ Error creating checkout session:', error);
    
    // Log more details about the error
    if (error.type) {
      console.error(`❌ Stripe error type: ${error.type}`);
    }
    
    if (error.code) {
      console.error(`❌ Error code: ${error.code}`);
    }
    
    if (error.raw) {
      console.error('❌ Raw error:', error.raw);
    }
    
    // Check if it's a Stripe API error
    if (error.statusCode) {
      console.error(`❌ Status code: ${error.statusCode}`);
    }
    
    // Return a more helpful error message
    res.status(500).json({ 
      error: error.message,
      type: error.type || 'unknown',
      code: error.code || 'unknown'
    });
  }
});

// Success route
app.get('/success', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Payment Successful</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; text-align: center; padding: 40px; }
          h1 { color: #32CD32; }
          p { font-size: 18px; }
          button { background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 16px; }
        </style>
        <script>
          function closeWindow() {
            window.close();
          }
        </script>
      </head>
      <body>
        <h1>Payment Successful!</h1>
        <p>Thank you for upgrading to Xigrecorder Premium.</p>
        <p>You can now return to the app and enjoy unlimited recordings.</p>
        <button onclick="closeWindow()">Close</button>
      </body>
    </html>
  `);
});

// Cancel route
app.get('/cancel', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>Payment Cancelled</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; text-align: center; padding: 40px; }
          h1 { color: #FF6347; }
          p { font-size: 18px; }
          button { background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 16px; }
        </style>
        <script>
          function closeWindow() {
            window.close();
          }
        </script>
      </head>
      <body>
        <h1>Payment Cancelled</h1>
        <p>Your payment was cancelled.</p>
        <p>You can try again anytime from the app.</p>
        <button onclick="closeWindow()">Close</button>
      </body>
    </html>
  `);
});

// Webhook to handle Stripe events
app.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  let event;
  
  try {
    // Verify the webhook signature
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || 'whsec_test'
    );
  } catch (err) {
    console.error(`Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  
  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    
    // Here you would update the user's account in your database
    console.log('Payment successful for session:', session.id);
    
    // In a real implementation, you would:
    // 1. Get the user email from session.customer_details.email
    // 2. Update the user's account to premium/unlimited in your database
  }
  
  res.json({received: true});
});

// Start the server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});