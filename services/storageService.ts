import { OrderRecord } from '../types';

export const storageService = {
  // Export orders to a JSON file (Download)
  exportToJson: (orders: OrderRecord[]) => {
    const jsonString = JSON.stringify(orders, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `smm_orders_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  // Import orders from a JSON file
  importFromJson: (file: File): Promise<OrderRecord[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const result = event.target?.result as string;
          const parsed = JSON.parse(result);
          if (Array.isArray(parsed)) {
            resolve(parsed);
          } else {
            reject(new Error('Invalid JSON format: Expected an array'));
          }
        } catch (e) {
          reject(new Error('Failed to parse JSON file'));
        }
      };
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsText(file);
    });
  }
};