import api from "./api";

export const registerUser = async (userData) => {
    const response = await api.post("/api/auth/register", userData);
    return response.data;
};

export const loginUser = async (credentials) => {
    const response = await api.post("/api/auth/login", credentials);

    const token = response.data.token;

    if (token) {
        localStorage.setItem("token", token);
    }

    return response.data;
};

export const logoutUser = () => {
    localStorage.removeItem("token");
};