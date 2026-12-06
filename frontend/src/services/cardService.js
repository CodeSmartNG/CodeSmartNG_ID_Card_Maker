import api from './api';

export const cardService = {
  // Create a new card draft (with design data)
  create: (data) => api.post('/cards', {
    memberId: data.memberId,
    template: data.template || 'classic',
    // 👇 Pass the full design JSON so the PDF generator knows what to render
    designJson: data.designJson || {
      front: {
        template: data.template || 'classic',
        primaryColor: '#4f46e5',
        showQrCode: true,
      },
      back: {
        terms: 'This card remains the property of the issuing organization.',
        hasSignature: true,
        hasQrCode: true,
      },
    },
  }),
  
  // Get card details
  get: (id) => api.get(`/cards/${id}`),
  
  // Update card design (template change)
  update: (id, data) => api.put(`/cards/${id}`, data),
  
  // Get PDF preview (returns base64)
  preview: (id) => api.get(`/cards/${id}/preview`),
};
