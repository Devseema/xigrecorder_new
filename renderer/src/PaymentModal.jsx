// renderer/src/PaymentModal.jsx
import React, { useState } from 'react';
import { STRIPE_PUBLISHABLE_KEY } from './stripeConfig';
import './App.css';

export default function PaymentModal({ isOpen, onClose, onSuccess, customMessage }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if we're in Electron
      if (window.electronAPI && window.electronAPI.initiateStripeCheckout) {
        // If we're in Electron, use IPC to communicate with the main process
        const result = await window.electronAPI.initiateStripeCheckout();
        
        if (result.success) {
          // Handle success - unlock unlimited recordings
          if (onSuccess) onSuccess();
          onClose();
        } else {
          setError(result.error || 'Failed to initiate checkout');
        }
      } else {
        // Direct API call if not in Electron (browser testing)
        const response = await fetch('http://localhost:3000/api/create-checkout-session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            productName: 'Xigrecorder Premium'
          }),
        });

        const session = await response.json();
        
        if (session.url) {
          // Redirect to Stripe Checkout
          window.open(session.url, '_blank');
          
          // For demo purposes, simulate successful payment
          setTimeout(() => {
            if (onSuccess) onSuccess();
            onClose();
          }, 3000);
        } else {
          setError('Failed to create checkout session');
        }
      }
    } catch (err) {
      console.error('Payment error:', err);
      setError(err.message || 'An error occurred during checkout');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', 
      left: 0, 
      right: 0, 
      top: 0, 
      bottom: 0,
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      zIndex: 3000,
      background: 'rgba(0,0,0,0.5)'
    }}>
      <div style={{
        width: 420, 
        background: '#0b1520', 
        borderRadius: 12, 
        padding: 18, 
        boxShadow: '0 8px 30px rgba(0,0,0,0.6)'
      }}>
        <div style={{
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center'
        }}>
          <div style={{fontWeight: 700, fontSize: 18}}>Upgrade to Premium</div>
          <div 
            style={{cursor: 'pointer'}} 
            onClick={onClose}
          >×</div>
        </div>
        
        <div style={{marginTop: 12}}>
          {customMessage && (
            <div style={{
              color: '#ff6b6b',
              marginBottom: 16,
              fontWeight: 500
            }}>
              {customMessage}
            </div>
          )}
          
          <div style={{
            background: '#070b0f',
            borderRadius: 8,
            padding: 16,
            marginBottom: 16,
            border: '1px solid rgba(255,255,255,0.06)'
          }}>
            <div style={{
              fontWeight: 600,
              fontSize: 16,
              marginBottom: 8
            }}>
              Xigrecorder Premium
            </div>
            <div style={{
              fontSize: 24,
              fontWeight: 700,
              marginBottom: 12,
              color: '#4caf50'
            }}>
              $9.99
            </div>
            <ul style={{
              paddingLeft: 20,
              margin: '12px 0',
              color: '#9aa7b0'
            }}>
              <li>Unlimited recordings</li>
              <li>Higher quality video</li>
              <li>Premium status persists across sessions</li>
              <li>Priority support</li>
              <li>No watermarks</li>
            </ul>
          </div>
          
          {error && (
            <div style={{
              color: '#ff6b6b',
              marginBottom: 12,
              padding: 8,
              background: 'rgba(255,107,107,0.1)',
              borderRadius: 4,
              fontSize: 14
            }}>
              {error}
            </div>
          )}
          
          <button 
            className="primary"
            onClick={handleCheckout}
            disabled={loading}
            style={{
              width: '100%',
              padding: 10,
              marginTop: 8
            }}
          >
            {loading ? 'Processing...' : 'Checkout with Stripe'}
          </button>
          
          <div style={{
            marginTop: 12,
            textAlign: 'center',
            fontSize: 12,
            color: '#9aa7b0'
          }}>
            🔒 Secure payment via Stripe
          </div>
        </div>
      </div>
    </div>
  );
}
