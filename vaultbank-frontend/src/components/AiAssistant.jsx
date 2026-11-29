import { useState } from "react";

const API_BASE = "http://localhost:8081";

export default function AiAssistant({ accountId = null }) {
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const getAuthHeaders = () => ({
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
    });

    const handleGetInsights = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch(`${API_BASE}/ai/insights`, {
                headers: getAuthHeaders(),
            });
            if (!res.ok) throw new Error("Could not fetch AI insights");
            const data = await res.json();
            setAnswer(data.answer);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAsk = async (e) => {
        e.preventDefault();
        if (!question.trim()) return;

        setLoading(true);
        setError("");
        try {
            const res = await fetch(`${API_BASE}/ai/ask`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({ question, accountId }),
            });
            if (!res.ok) throw new Error("Failed to get response from AI assistant");
            const data = await res.json();
            setAnswer(data.answer);
            setQuestion("");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ marginTop: "24px", padding: "16px", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <h3 style={{ margin: 0 }}>VaultBank AI Assistant</h3>
                <button
                    onClick={handleGetInsights}
                    disabled={loading}
                    style={{
                        padding: "8px 14px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: "#2563eb",
                        color: "#fff",
                        cursor: "pointer",
                    }}
                >
                    {loading ? "Thinking..." : "Get Spending Insights"}
                </button>
            </div>

            <form onSubmit={handleAsk} style={{ display: "flex", gap: "8px" }}>
                <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about your balance, recent transfers, or savings..."
                    style={{
                        flex: 1,
                        padding: "10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                    }}
                />
                <button
                    type="submit"
                    disabled={loading || !question.trim()}
                    style={{
                        padding: "10px 16px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        cursor: "pointer",
                    }}
                >
                    Ask
                </button>
            </form>

            {error && <p style={{ color: "#dc2626", marginTop: "12px" }}>{error}</p>}

            {answer && (
                <div
                    style={{
                        marginTop: "14px",
                        padding: "12px",
                        backgroundColor: "#f8fafc",
                        borderRadius: "8px",
                        whiteSpace: "pre-wrap",
                        lineHeight: 1.5,
                    }}
                >
                    {answer}
                </div>
            )}
        </div>
    );
}