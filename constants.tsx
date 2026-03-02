
import { Template } from './types';

// Strict A4 Vertical (300 DPI): 2480px x 3508px
export const DEFAULT_A4_TEMPLATE: Template = {
  id: 'template-a4-3x3-modern',
  name: 'A4 Moderno - 9 Ofertas (3x3)',
  background_image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=2480&h=900',
  layout_json: {
    canvas: { width: 2480, height: 3508 },
    slots: Array.from({ length: 9 }).map((_, i) => {
      const marginX = 80;
      const headerHeight = 900;
      const footerHeight = 200;
      const gap = 40;
      
      const cols = 3;
      const rows = 3;
      
      const availableWidth = 2480 - (marginX * 2);
      const availableHeight = 3508 - headerHeight - footerHeight;
      
      const slotWidth = (availableWidth - (gap * (cols - 1))) / cols;
      const slotHeight = (availableHeight - (gap * (rows - 1))) / rows;
      
      const col = i % cols;
      const row = Math.floor(i / cols);
      
      const startX = marginX + (col * (slotWidth + gap));
      const startY = headerHeight + (row * (slotHeight + gap));
      
      return {
        slot: i + 1,
        image: { 
          x: startX + 50, 
          y: startY + 180, 
          w: slotWidth - 100, 
          h: slotHeight - 450 
        },
        name: { 
          x: startX + (slotWidth / 2), 
          y: startY + 100, 
          max_width: slotWidth - 60 
        },
        price: { 
          x: startX + (slotWidth / 2), 
          y: startY + slotHeight - 80 
        }
      };
    })
  }
};
