import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { getMyAccounts, transferMoney } from "../services/accountService";

export default function Transfer() {
    const navigate = useNavigate();

    const [accounts, setAccounts] = useState([]);
    const [fromAccountId, setFromAccountId] = useState("");
    const [toAccountId, setToAccountId] = useState("");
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

            if (!preserveSelection) {
                if (list.length > 0) setFromAccountId(String(list[0].id));
                if (list.length > 1) setToAccountId(String(list[1].id));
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

    const formatOption = (account) =>
        `${account.accountHolderName} — ${account.accountType} (A/C ${account.accountNumber}) · ₹${Number(
            account.balance ?? 0
        ).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");

        const numericAmount = Number(amount);

        if (!fromAccountId || !toAccountId) {
            return setError("Select both the source and destination accounts.");
        }
        if (fromAccountId === toAccountId) {
            return setError("Source and destination accounts must be different.");
        }
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            return setError("Enter an amount greater than zero.");
        }

        const toAccount = accounts.find((acc) => String(acc.id) === toAccountId);
        if (!toAccount?.accountNumber) {
            return setError("Destination account number is missing.");
        }

        setLoading(true);

        try {
            await transferMoney({
                fromAccountId: Number(fromAccountId),
                toAccountId: Number(toAccountId),
                toAccountNumber: toAccount.accountNumber,
                destinationAccountNumber: toAccount.accountNumber,
                amount: numericAmount,
                idempotencyKey: crypto.randomUUID(),
            });

            setSuccess("Transfer completed successfully.");
            setAmount("");
            await loadAccounts(true);
        } catch (err) {
            if (err.response?.status === 401 || err.response?.status === 403) {
                setError("Your session may have expired. Please log in again.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Transfer failed. Check the account details and balances."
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
                    <ArrowLeftRight size={25} /> VaultBank
                </div>

                <h1>Fund Transfer</h1>
                <p className="subtitle">Transfer money between your accounts.</p>

                {error && <div className="error-message" role="alert">{error}</div>}
                {success && <div className="success-message" role="status">{success}</div>}

                {loadingAccounts ? (
                    <p>Loading your accounts...</p>
                ) : accounts.length < 2 ? (
                    <p>
                        You need at least two accounts to make a transfer between your
                        accounts.
                    </p>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <label htmlFor="fromAccount">From account</label>
                        <select
                            id="fromAccount"
                            value={fromAccountId}
                            onChange={(e) => setFromAccountId(e.target.value)}
                            required
                        >
                            {accounts.map((account) => (
                                <option key={account.id} value={account.id}>
                                    {formatOption(account)}
                                </option>
                            ))}
                        </select>

                        <label htmlFor="toAccount">To account</label>
                        <select
                            id="toAccount"
                            value={toAccountId}
                            onChange={(e) => setToAccountId(e.target.value)}
                            required
                        >
                            {accounts.map((account) => (
                                <option key={account.id} value={account.id}>
                                    {formatOption(account)}
                                </option>
                            ))}
                        </select>

                        <label htmlFor="transferAmount">Amount (₹)</label>
                        <input
                            id="transferAmount"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount"
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? "Processing..." : "Transfer Money"}
                        </button>
                    </form>
                )}
            </section>
        </main>
    );
}