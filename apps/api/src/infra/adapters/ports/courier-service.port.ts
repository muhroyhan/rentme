// §2.1.6 — MVP adapter: none yet — "Fase 2" (Go-Send/Deliveree sandbox).
// TODO(delivery/logistics sprint, post-MVP "Fase 2"): real sandbox adapter
// behind this interface; third-party courier statuses must be mapped at the
// adapter boundary and never leak raw into domain/ (CLAUDE.md §2.1).
export interface ShipmentRequest {
  orderlineId: string;
  originAddress: string;
  destinationAddress: string;
}

export interface ShipmentResult {
  trackingId: string;
  status: 'requested' | 'picked_up' | 'in_transit' | 'delivered' | 'failed';
}

export interface CourierService {
  requestShipment(request: ShipmentRequest): Promise<ShipmentResult>;
  trackShipment(trackingId: string): Promise<ShipmentResult>;
}
