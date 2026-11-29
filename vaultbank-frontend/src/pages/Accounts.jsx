import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CreditCard, Wallet } from "lucide-react";
import { createAccount, getMyAccounts } from "../services/accountService";

export default function Accounts() {
    const navigate = useNavigate();

    const [accounts, setAccounts] = useState([]);
    const [loadingAccounts, setLoadingAccounts] = useState(true);
    const [accountHolderName, setAccountHolderName] = useState("");
    const [accountType, setAccountType] = useState("SAVINGS");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadAccounts = async () => {
        try {
            setLoadingAccounts(true);
            const data = await getMyAccounts();
            setAccounts(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Failed to load accounts:", err);
            setError("Unable to load your accounts.");
        } finally {
            setLoadingAccounts(false);
        }
    };

    useEffect(() => {
        loadAccounts();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            await createAccount({
                accountHolderName: accountHolderName.trim(),
                accountType,
            });

            setAccountHolderName("");
            setAccountType("SAVINGS");
            setSuccess("Account created successfully!");
            await loadAccounts();
        } catch (err) {
            console.error("Account creation failed:", err);

            if (err.response?.status === 401 || err.response?.status === 403) {
                setError("Your session may have expired. Please log in again.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to create your account. Please check your details and try again."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-card" style={{ maxWidth: "600px", width: "100%" }}>
                <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        margin: "0 0 24px",
                        padding: "0",
                        background: "transparent",
                        color: "#2457d6",
                    }}
                >
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </button>

                <div className="brand">
                    <Wallet size={25} style={{ verticalAlign: "middle", marginRight: 8 }} />
                    VaultBank
                </div>

                <h1>My Accounts</h1>
                <p className="subtitle">View your existing accounts or open a new one.</p>

                {/* Existing Accounts List */}
                <div style={{ marginBottom: "28px" }}>
                    {loadingAccounts ? (
                        <p>Loading your accounts...</p>
                    ) : accounts.length === 0 ? (
                        <p style={{ color: "#64748b" }}>
                            You don't have any accounts yet. Create your first one below.
                        </p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            {accounts.map((account) => (
                                <div
                                    key={account.id}
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        padding: "14px 16px",
                                        border: "1px solid #e2e8f0",
                                        borderRadius: "10px",
                                        background: "#f8fafc",
                                    }}
                                >
                                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                        <CreditCard size={20} color="#2457d6" />
                                        <div>
                                            <div style={{ fontWeight: 600 }}>
                                                {account.accountHolderName}
                                            </div>
                                            <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
                                                {account.accountType} · A/C {account.accountNumber}
                                            </div>
                                        </div>
                                    </div>
                                    <strong>
                                        {Number(account.balance ?? 0).toLocaleString("en-IN", {
                                            style: "currency",
                                            currency: "INR",
                                            minimumFractionDigits: 2,
                                        })}
                                    </strong>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "24px 0" }} />

                <h2 style={{ marginBottom: "8px" }}>Create a new account</h2>

                {error && (
                    <div className="error-message" role="alert">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="success-message" role="status">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <label htmlFor="accountHolderName">Account holder name</label>
                    <input
                        id="accountHolderName"
                        type="text"
                        value={accountHolderName}
                        onChange={(event) => setAccountHolderName(event.target.value)}
                        placeholder="Enter account holder name"
                        required
                        minLength={2}
                        maxLength={100}
                    />

                    <label htmlFor="accountType">Account type</label>
                    <select
                        id="accountType"
                        value={accountType}
                        onChange={(event) => setAccountType(event.target.value)}
                        style={{
                            width: "100%",
                            padding: "13px 14px",
                            border: "1px solid #d8deea",
                            borderRadius: "9px",
                            background: "white",
                        }}
                    >
                        <option value="SAVINGS">Savings</option>
                        <option value="CURRENT">Current</option>
                    </select>

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating account..." : "Create Account"}
                    </button>
                </form>

                <p className="auth-footer">
                    Your new account will start with a zero balance.
                </p>
            </section>
        </main>
    );
}