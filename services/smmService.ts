import { SmmService, ApiBalanceResponse, ApiAddOrderResponse, ApiStatusResponse } from '../types';

// API Configuration
const TARGET_API_URL = 'https://smmel7ot.com/api/v2';
const API_KEY = '63a42f8467cacb9a399e0f1b81926de0';

// Switch to corsproxy.io as it is more stable for POST requests
const PROXY_URL = 'https://corsproxy.io/?';

/**
 * Generic function to make POST requests to the SMM API via Proxy
 */
async function callApi<T>(action: string, params: Record<string, string | number> = {}): Promise<T> {
  const formData = new URLSearchParams();
  formData.append('key', API_KEY);
  formData.append('action', action);
  
  Object.entries(params).forEach(([key, value]) => {
    formData.append(key, String(value));
  });

  // corsproxy.io requires the target URL to be appended as a query parameter (encoded is safer)
  const finalUrl = `${PROXY_URL}${encodeURIComponent(TARGET_API_URL)}`;

  try {
    const response = await fetch(finalUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData,
    });

    if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
    }

    const text = await response.text();
    
    // Attempt to parse JSON
    try {
      const data = JSON.parse(text);
      
      // SMM APIs sometimes return { error: "message" } even on 200 OK
      if (data.error) {
        throw new Error(data.error);
      }
      
      return data as T;
    } catch (e: any) {
      console.error("Raw response:", text);
      // If the error message is already set by the API check above, throw it.
      if (e.message && !e.message.includes('JSON')) {
          throw e;
      }
      throw new Error("Invalid response from API");
    }

  } catch (error) {
    console.error(`Error calling ${action}:`, error);
    throw error;
  }
}

export const smmApi = {
  getServices: () => callApi<SmmService[]>('services'),
  
  getBalance: () => callApi<ApiBalanceResponse>('balance'),
  
  addOrder: (serviceId: string, link: string, quantity: number) => 
    callApi<ApiAddOrderResponse>('add', {
      service: serviceId,
      link: link,
      quantity: quantity
    }),

  getOrderStatus: (orderId: string) => 
    callApi<ApiStatusResponse>('status', {
      order: orderId
    }),
    
  getMultiStatus: (orderIds: string[]) => 
    callApi<Record<string, ApiStatusResponse>>('status', {
        orders: orderIds.join(',')
    })
};