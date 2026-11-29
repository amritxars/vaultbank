import api from "./api";

export const getMyAccounts = async () => {
    const response = await api.get("/accounts");
    return response.data;
};

export const createAccount = async (accountData) => {
    const response = await api.post("/accounts", accountData);
    return response.data;
};

export const depositMoney = async (accountId, amount) => {
    const response = await api.post(`/accounts/${accountId}/deposit`, {
        amount: Number(amount),
    });
    return response.data;
};

export const withdrawMoney = async (accountId, amount) => {
    const response = await api.post(`/accounts/${accountId}/withdraw`, {
        amount: Number(amount),
    });
    return response.data;
};

export const transferMoney = async (transferData) => {
    const response = await api.post("/accounts/transfer", transferData);
    return response.data;
};