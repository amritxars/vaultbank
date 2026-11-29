import { useEffect, useState } from "react";

const API_BASE = "http://localhost:8081";

export default function TransactionHistory({ accountId, refreshKey = 0 }) {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!accountId) return;

        const fetchTransactions = async () => {
            setLoading(true);
            setError("");
            try {
                const token = localStorage.getItem("token");
                const res = await fetch(`${API_BASE}/accounts/${accountId}/transactions`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                if (!res.ok) throw new Error("Failed to load transactions");
                const data = await res.json();
                setTransactions(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchTransactions();
    }, [accountId, refreshKey]);

    if (!accountId) return null;

    const isCredit = (type) => type === "DEPOSIT" || type === "TRANSFER_IN";

    return (
        <div style={{ marginTop: "24px", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
            <h3 style={{ marginTop: 0 }}>Transaction History</h3>

            {loading && <p>Loading transactions...</p>}
            {error && <p style={{ color: "#dc2626" }}>{error}</p>}

            {!loading && !error && transactions.length === 0 && (
                <p style={{ color: "#64748b" }}>No transactions yet for this account.</p>
            )}

            {!loading && transactions.length > 0 && (
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                        <thead>
                        <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
                            <th style={{ padding: "8px" }}>Date</th>
                            <th style={{ padding: "8px" }}>Type</th>
                            <th style={{ padding: "8px" }}>Description</th>
                            <th style={{ padding: "8px" }}>Amount</th>
                            <th style={{ padding: "8px" }}>Balance After</th>
                        </tr>
                        </thead>
                        <tbody>
                        {transactions.map((tx) => (
                            <tr key={tx.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                <td style={{ padding: "8px" }}>
                                    {new Date(tx.timestamp).toLocaleString()}
                                </td>
                                <td style={{ padding: "8px", fontWeight: 600 }}>
                                    {tx.type.replace("_", " ")}
                                </td>
                                <td style={{ padding: "8px" }}>{tx.description || "-"}</td>
                                <td
                                    style={{
                                        padding: "8px",
                                        fontWeight: 600,
                                        color: isCredit(tx.type) ? "#16a34a" : "#dc2626",
                                    }}
                                >
                                    {isCredit(tx.type) ? "+" : "-"}₹{Number(tx.amount).toLocaleString()}
                                </td>
                                <td style={{ padding: "8px" }}>
                                    ₹{Number(tx.balanceAfter).toLocaleString()}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}