import {
    addWarranty,
    editWarranty,
    removeWarranty,
    setWarranties,
    startAddWarranty,
    startEditWarranty,
    startRemoveWarranty,
    startSetWarranties
} from "../../actions/warranty";
import { login } from '../../actions/auth';
import { convex } from '../../convex/convex';
import warranties from "../fixtures/warranties";

vi.mock('../../convex/convex', () => ({
    convex: { query: vi.fn(), mutation: vi.fn() },
    authActions: {}
}));

const { id, ...warranty } = warranties[0];

const run = async (action) => {
    const dispatch = vi.fn();
    await action(dispatch);
    return dispatch.mock.calls.map(([dispatched]) => dispatched);
};

test('should save a warranty and then add it to the store', async () => {
    convex.mutation.mockResolvedValueOnce('new-id');
    expect(await run(startAddWarranty(warranty))).toEqual([addWarranty({ id: 'new-id', ...warranty })]);
    expect(convex.mutation.mock.lastCall[1]).toEqual(warranty);
});

test('should save an edit and then update the store', async () => {
    convex.mutation.mockResolvedValueOnce(null);
    expect(await run(startEditWarranty(id, warranty))).toEqual([editWarranty(id, warranty)]);
    expect(convex.mutation.mock.lastCall[1]).toEqual({ id, warranty });
});

test('should remove a warranty and then drop it from the store', async () => {
    convex.mutation.mockResolvedValueOnce(null);
    expect(await run(startRemoveWarranty(id))).toEqual([removeWarranty(id)]);
    expect(convex.mutation.mock.lastCall[1]).toEqual({ id });
});

test('should leave the store alone when saving fails', async () => {
    convex.mutation.mockRejectedValueOnce(new Error('no'));
    const dispatch = vi.fn();
    await expect(startAddWarranty(warranty)(dispatch)).rejects.toThrow('no');
    expect(dispatch).not.toHaveBeenCalled();
});

test('should load the user and their warranties', async () => {
    convex.query.mockResolvedValueOnce({ uid: 'user', warranties });
    expect(await run(startSetWarranties())).toEqual([login('user'), setWarranties(warranties)]);
});

test('should setup addWarranty action object', () => {
    const action = addWarranty(warranties[0]);
    expect(action).toEqual({
        type: 'ADD_WARRANTY',
        warranty: warranties[0]
    });
});

test('should setup editWarranty action object', () => {
    const updates = { number: '123', other: 'abc123'};
    const action = editWarranty(warranties[0].id, updates);
    expect(action).toEqual({
        type: 'EDIT_WARRANTY',
        id: warranties[0].id,
        updates
    });
});

test('should setup removeWarranty action object', () => {
    const action = removeWarranty(warranties[0].id);
    expect(action).toEqual({
        type: 'REMOVE_WARRANTY',
        id: warranties[0].id
    });
});
