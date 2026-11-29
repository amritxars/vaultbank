import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Wallet } from "lucide-react";
import { getMyAccounts, withdrawMoney } from "../services/accountService";

export default function Withdraw() {
    const navigate = useNavigate();

    const [accounts, setAccounts] = useState([]);
    const [accountId, setAccountId] = useState("");
    const [amount, setAmount] = useState("");
    const [loading, setLoading] = useState(false);
    const [loadingAccounts, setLoadingAccounts] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadAccounts = async (preserveSelection = false) => {
        try {
            const data = await getMyAccounts();
            const list = Array.isArray(data) ? data : [];
            setAccounts(list);
            if (!preserveSelection && list.length > 0) {
                setAccountId(String(list[0].id));
            }
        } catch {
            setError("Unable to load your accounts.");
        } finally {
            setLoadingAccounts(false);
        }
    };

    useEffect(() => {
        loadAccounts(false);
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");

        const numericAmount = Number(amount);

        if (!accountId) return setError("Please select an account.");
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            return setError("Enter an amount greater than zero.");
        }

        setLoading(true);

        try {
            await withdrawMoney(accountId, numericAmount);
            setSuccess("Withdrawal completed successfully.");
            setAmount("");
            await loadAccounts(true);
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                setError("Your session may have expired. Please log in again.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Withdrawal failed. Check your balance and try again."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-card">
                <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="back-button"
                >
                    <ArrowLeft size={17} /> Back to Dashboard
                </button>

                <div className="brand">
                    <Wallet size={25} /> VaultBank
                </div>

                <h1>Withdraw Money</h1>
                <p className="subtitle">Withdraw money from your account.</p>

                {error && <div className="error-message" role="alert">{error}</div>}
                {success && <div className="success-message" role="status">{success}</div>}

                {loadingAccounts ? (
                    <p>Loading your accounts...</p>
                ) : accounts.length === 0 ? (
                    <p>You don't have an account yet. Create one first.</p>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <label htmlFor="withdrawAccount">Select account</label>
                        <select
                            id="withdrawAccount"
                            value={accountId}
                            onChange={(e) => setAccountId(e.target.value)}
                            required
                        >
                            {accounts.map((account) => (
                                <option key={account.id} value={account.id}>
                                    {account.accountHolderName} — {account.accountType} (A/C{" "}
                                    {account.accountNumber}) · ₹
                                    {Number(account.balance ?? 0).toLocaleString("en-IN", {
                                        minimumFractionDigits: 2,
                                    })}
                                </option>
                            ))}
                        </select>

                        <label htmlFor="withdrawAmount">Amount (₹)</label>
                        <input
                            id="withdrawAmount"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount"
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? "Processing..." : "Withdraw Money"}
                        </button>
                    </form>
                )}
            </section>
        </main>
    );
}