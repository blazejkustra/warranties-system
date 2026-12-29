import { api } from '../../convex/_generated/api';
import { convex } from '../convex/convex';
import { login } from './auth';

//ADD_WARRANTY
export const addWarranty = (warranty) => ({
    type: 'ADD_WARRANTY',
    warranty
});

export const startAddWarranty = (warrantyData = {}) => {
    return (dispatch) => {
        const {
            category = 'buy',
            number = '',
            item = '',
            model = '',
            serialNumber = '',
            startDate = 0,
            duration = 0,
            invoice = '',
            other = ''
        } = warrantyData;

        const warranty = {
            category, number, item, model, serialNumber, startDate, duration, invoice, other
        }

        return convex.mutation(api.warranties.create, warranty).then((id) => {
            dispatch(addWarranty({
                id,
                ...warranty
            }));
        });
    };
};

//REMOVE_WARRANTY
export const removeWarranty = (id) => ({
    type: 'REMOVE_WARRANTY',
    id
});

export const startRemoveWarranty = (id) => {
    return (dispatch) => {
        return convex.mutation(api.warranties.remove, { id }).then(() => {
            dispatch(removeWarranty(id));
        });
    };
};

//EDIT_WARRANTY
export const editWarranty = (id, updates) => ({
    type: 'EDIT_WARRANTY',
    id,
    updates
});

export const startEditWarranty = (id, updates) => {
    return (dispatch) => {
        return convex.mutation(api.warranties.update, { id, warranty: updates }).then(() => {
            dispatch(editWarranty(id, updates));
        });
    };
};

//SET_WARRANTIES
export const setWarranties = (warranties) => ({
    type: 'SET_WARRANTIES',
    warranties
});

export const startSetWarranties = () => {
    return (dispatch) => {
        return convex.query(api.warranties.list, {}).then(({ uid, warranties }) => {
            dispatch(login(uid));
            dispatch(setWarranties(warranties));
        });
    };
};
