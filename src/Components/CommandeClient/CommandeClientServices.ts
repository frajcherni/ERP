import { BonCommandeClient } from "../Article/Interfaces";

const API_BASE = process.env.REACT_APP_API_BASE;


// *************************************** BON COMMANDE CLIENT
export const fetchBonsCommandeClient = async (): Promise<BonCommandeClient[]> => {
    try {
        const response = await fetch(`${API_BASE}/bons-commande-client/getAllBonCommandeClient`);
        if (!response.ok) {
            throw new Error('Failed to fetch client orders');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching client orders:', error);
        throw error;
    }
};

export const fetchBonsCommandeClientPaginated = async (params: {
    page?: number;
    limit?: number;
    search?: string;
    searchPhone?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
}): Promise<{
    bons: BonCommandeClient[];
    pagination: {
        totalCount: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}> => {
    try {
        const queryParams = new URLSearchParams();
        if (params.page != null) queryParams.append("page", params.page.toString());
        if (params.limit != null) queryParams.append("limit", params.limit.toString());
        if (params.search) queryParams.append("search", params.search);
        if (params.searchPhone) queryParams.append("searchPhone", params.searchPhone);
        if (params.status) queryParams.append("status", params.status);
        if (params.startDate) queryParams.append("startDate", params.startDate);
        if (params.endDate) queryParams.append("endDate", params.endDate);

        const response = await fetch(`${API_BASE}/bons-commande-client/paginated?${queryParams.toString()}`);
        if (!response.ok) {
            throw new Error('Failed to fetch paginated client orders');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching paginated client orders:', error);
        throw error;
    }
};

export const fetchNextCommandeNumber = async (): Promise<string> => {

    const response = await fetch(`${API_BASE}/bons-commande-client/getnumbercommande`);
    if (!response.ok) throw new Error("Failed to fetch next commande number");
    const data = await response.json();
    return data.numeroCommande;
};

export const createBonCommandeClient = async (bonCommande: Omit<BonCommandeClient, 'id'>): Promise<BonCommandeClient> => {
    debugger
    try {
        const response = await fetch(`${API_BASE}/bons-commande-client/addBonCommandeClient`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });
        console.log(bonCommande)
        if (!response.ok) {
            throw new Error('Failed to create client order');
        }
        return await response.json();
    } catch (error) {
        console.error('Error creating client order:', error);
        throw error;
    }
};

export const createBonCommandeClientBasedOnDevis = async (bonCommande: Omit<BonCommandeClient, 'id'>): Promise<BonCommandeClient> => {

    try {
        const response = await fetch(`${API_BASE}/bons-commande-client/createBonCommandeClientBasedOnDevis`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });
        console.log(bonCommande)
        if (!response.ok) {
            throw new Error('Failed to create client order');
        }
        return await response.json();
    } catch (error) {
        console.error('Error creating client order:', error);
        throw error;
    }
};

export const updateBonCommandeClient = async (id: number, bonCommande: Partial<BonCommandeClient>): Promise<BonCommandeClient> => {
    try {
        const response = await fetch(`${API_BASE}/bons-commande-client/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });

        if (!response.ok) {
            // Try to get the error message from backend response
            const errorData = await response.json();
            const errorMessage = errorData.message || `Failed to update client order: ${response.status} ${response.statusText}`;
            throw new Error(errorMessage);
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating client order:', error);
        throw error;
    }
};
// ── Website orders: status workflow ───────────────────────────────
/** One line of what marking a website order "Livre" takes out of a depot. */
export interface WebDeliveryLine {
    /** The order line (an article can appear on more than one line). */
    line_id: number;
    article_id: number | null;
    reference: string | null;
    designation: string;
    quantite: number;
    dejaLivree: number;
    aLivrer: number;
    /** Current stock in the chosen depot; null when no depot was given. */
    stockDepot: number | null;
}

export type WebOrderStep = 'Confirme' | 'Livre' | 'Annule';

/** What marking a website order "Livre" would take out of that depot. */
export const fetchWebOrderDeliveryPreview = async (id: number, depotId?: number | null): Promise<WebDeliveryLine[]> => {
    const query = depotId ? `?depot_id=${depotId}` : '';
    const response = await fetch(`${API_BASE}/bons-commande-client/${id}/web-livraison${query}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Échec du chargement de la livraison');
    return data.lines || [];
};

/**
 * Moves a website order along En Attente → Confirme → Livre, or to Annule.
 * For "Livre", `lines` is what to deliver now per order line (everything left
 * when omitted); the order then ends "Livre" or "Partiellement Livre".
 */
export const updateWebOrderStatus = async (
    id: number,
    status: WebOrderStep,
    depotId?: number | null,
    lines?: { line_id: number; quantite: number }[]
): Promise<{ status: string; depot: { id: number; nom: string } | null; moved: { designation: string; quantite: number }[] }> => {
    const response = await fetch(`${API_BASE}/bons-commande-client/${id}/web-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, depot_id: depotId ?? undefined, lines }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Échec du changement de statut');
    return data;
};

export const deleteBonCommandeClient = async (id: number): Promise<void> => {
    try {
        const response = await fetch(`${API_BASE}/bons-commande-client/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error('Failed to delete client order');
        }
    } catch (error) {
        console.error('Error deleting client order:', error);
        throw error;
    }
};


// *************************************** BON COMMANDE CLIENT


export const createDevis = async (bonCommande: Omit<BonCommandeClient, 'id'>): Promise<BonCommandeClient> => {
    debugger
    try {
        const response = await fetch(`${API_BASE}/devis/addBonCommandeClient`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });
        if (!response.ok) {
            throw new Error('Failed to create client order');
        }
        return await response.json();
    } catch (error) {
        console.error('Error creating client order:', error);
        throw error;
    }
};


export const deleteDevis = async (id: number): Promise<void> => {
    try {
        const response = await fetch(`${API_BASE}/devis/deleteDevisClient/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error('Failed to delete client order');
        }
    } catch (error) {
        console.error('Error deleting client order:', error);
        throw error;
    }
};

export const fetchDevis = async (): Promise<BonCommandeClient[]> => {

    try {
        const response = await fetch(`${API_BASE}/devis/getAllBonCommandeClient`);
        if (!response.ok) {
            throw new Error('Failed to fetch client orders');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching client orders:', error);
        throw error;
    }
};

export const fetchDevisPaginated = async (params: {
    page?: number;
    limit?: number;
    search?: string;
    searchPhone?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
}): Promise<{
    devis: BonCommandeClient[];
    pagination: {
        totalCount: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}> => {
    try {
        const queryParams = new URLSearchParams();
        if (params.page != null) queryParams.append("page", params.page.toString());
        if (params.limit != null) queryParams.append("limit", params.limit.toString());
        if (params.search) queryParams.append("search", params.search);
        if (params.searchPhone) queryParams.append("searchPhone", params.searchPhone);
        if (params.status) queryParams.append("status", params.status);
        if (params.startDate) queryParams.append("startDate", params.startDate);
        if (params.endDate) queryParams.append("endDate", params.endDate);

        const response = await fetch(`${API_BASE}/devis/paginated?${queryParams.toString()}`);
        if (!response.ok) {
            throw new Error('Failed to fetch paginated devis');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching paginated devis:', error);
        throw error;
    }
};

export const updateDevis = async (id: number, bonCommande: Partial<BonCommandeClient>): Promise<BonCommandeClient> => {
    debugger
    try {
        const response = await fetch(`${API_BASE}/devis/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });
        if (!response.ok) {
            throw new Error('Failed to update client order');
        }
        return await response.json();
    } catch (error) {
        console.error('Error updating client order:', error);
        throw error;
    }
};










//************************************************ fetchVenteComptoire

export const fetchVenteComptoire = async (): Promise<BonCommandeClient[]> => {
    try {
        const response = await fetch(`${API_BASE}/VenteComptoire/getAllVenteComptoire`);
        if (!response.ok) {
            throw new Error('Failed to fetch client orders');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching client orders:', error);
        throw error;
    }
};

export const fetchVenteComptoirePaginated = async (params: {
    page?: number;
    limit?: number;
    search?: string;
    searchPhone?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
}): Promise<{
    bons: BonCommandeClient[];
    pagination: {
        totalCount: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}> => {
    try {
        const queryParams = new URLSearchParams();
        if (params.page != null) queryParams.append("page", params.page.toString());
        if (params.limit != null) queryParams.append("limit", params.limit.toString());
        if (params.search) queryParams.append("search", params.search);
        if (params.searchPhone) queryParams.append("searchPhone", params.searchPhone);
        if (params.status) queryParams.append("status", params.status);
        if (params.startDate) queryParams.append("startDate", params.startDate);
        if (params.endDate) queryParams.append("endDate", params.endDate);

        const response = await fetch(`${API_BASE}/VenteComptoire/paginated?${queryParams.toString()}`);
        if (!response.ok) {
            throw new Error('Failed to fetch paginated vente comptoire');
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching paginated vente comptoire:', error);
        throw error;
    }
};


export const CreateVenteComptoire = async (bonCommande: Omit<BonCommandeClient, 'id'>): Promise<BonCommandeClient> => {
    try {
        const response = await fetch(`${API_BASE}/VenteComptoire/addVenteComptoire`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });
        if (!response.ok) {
            const data = await response.json().catch(() => null);
            throw new Error(
                [data?.message, data?.error].filter(Boolean).join(' : ') ||
                'Échec de la création de la vente'
            );
        }
        return await response.json();
    } catch (error) {
        console.error('Error creating client order:', error);
        throw error;
    }
};


export const updateventecomptoire = async (id: number, bonCommande: Partial<BonCommandeClient>): Promise<BonCommandeClient> => {
    try {
        const response = await fetch(`${API_BASE}/VenteComptoire/updateventecomptoire/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bonCommande),
        });
        if (!response.ok) {
            throw new Error('Failed to update client order');
        }
        return await response.json();
    } catch (error) {
        console.error('Error updating client order:', error);
        throw error;
    }
};


export const deleteventecomptoire = async (id: number): Promise<void> => {
    try {
        const response = await fetch(`${API_BASE}/VenteComptoire/deleteventecomptoire/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error('Failed to delete client order');
        }
    } catch (error) {
        console.error('Error deleting client order:', error);
        throw error;
    }
};






export const fetchNextVenteComptoireNumber = async (): Promise<string> => {
    const response = await fetch(`${API_BASE}/VenteComptoire/fetchNextVenteComptoireNumber`);
    if (!response.ok) throw new Error("Failed to fetch next commande number");
    const data = await response.json();
    return data.numeroCommande;
};

