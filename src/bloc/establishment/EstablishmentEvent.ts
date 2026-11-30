/**
 * Eventos de Establecimientos (`src/bloc/establishment/EstablishmentEvent.ts`)
 */

export type EstablishmentEvent =
  | { type: 'LOAD_ESTABLISHMENTS' }
  | { type: 'LOAD_ESTABLISHMENT_BY_ID'; payload: { establishmentId: string } }
  | { type: 'LOAD_ADMIN_ESTABLISHMENT'; payload: { adminId: string } }
  | {
      type: 'CREATE_ESTABLISHMENT';
      payload: {
        adminId: string;
        name: string;
        description: string;
        address: string;
        openTime: string;
        closeTime: string;
      };
    }
  | {
      type: 'UPDATE_ESTABLISHMENT';
      payload: {
        id: string;
        adminId: string;
        name: string;
        description: string;
        address: string;
        openTime: string;
        closeTime: string;
      };
    }
  | { type: 'CLEAR_ESTABLISHMENT_MESSAGES' }
  | { type: 'RESET_ESTABLISHMENTS' };
