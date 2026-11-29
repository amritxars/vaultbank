import {
    Wallet,
    ArrowUpRight,
    ArrowDownLeft,
    Send,
    Plus,
    CreditCard,
    History,
    LayoutDashboard,
    LogOut,
    Bell,
    Eye,
    EyeOff,
    TrendingUp,
    ArrowRight,
    Sun,
    Moon,
} from "lucide-react";

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../services/authService";
import { getMyAccounts } from "../services/accountService";
import { useTheme } from "../hooks/useTheme";

import TransactionHistory from "../components/TransactionHistory";
import AiAssistant from "../components/AiAssistant";

export default function Dashboard() {
    const [showBalance, setShowBalance] = useState(true);
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();

    const [accounts, setAccounts] = useState([]);
    const [selectedAccountId, setSelectedAccountId] = useState(null);
    const [loadingAccounts, setLoadingAccounts] = useState(true);
    const [accountError, setAccountError] = useState("");
    const [showNotifications, setShowNotifications] = useState(false);
    const [hasUnread, setHasUnread] = useState(true);

    const notifications = [
        ...(accounts.length === 0
            ? [{ id: "welcome", title: "Welcome to VaultBank", text: "Create your first account to start banking." }]
            : accounts
                .filter((acc) => Number(acc.balance ?? 0) < 500)
                .map((acc) => ({
                    id: `low-${acc.id}`,
                    title: "Low Balance Alert",
                    text: `${acc.accountHolderName} (****${String(acc.accountNumber).slice(-4)}) is below ₹500.`,
                }))),
        {
            id: "security",
            title: "Security Active",
            text: "Your session is protected with stateless JWT authentication.",
        },
    ];
    useEffect(() => {
        const fetchAccounts = async () => {
            try {
                setLoadingAccounts(true);
                setAccountError("");

                const data = await getMyAccounts();
                setAccounts(data);
                if (data.length > 0) {
                    setSelectedAccountId(data[0].id);
                }
            } catch (error) {
                console.error("Failed to fetch accounts:", error);

                if (error.response?.status === 401 || error.response?.status === 403) {
                    setAccountError(
                        "Your session may have expired. Please log in again."
                    );
                } else {
                    setAccountError(
                        "Unable to load accounts. Please try again."
                    );
                }
            } finally {
                setLoadingAccounts(false);
            }
        };

        fetchAccounts();
    }, []);

    const totalBalance = accounts.reduce(
        (total, account) => total + Number(account.balance ?? 0),
        0
    );

    const handleLogout = () => {
        logoutUser();
        navigate("/login");
    };

    return (
        <div className="dashboard-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="brand">
                    <div className="brand-icon">
                        <Wallet size={23} />
                    </div>
                    <span>VaultBank</span>
                </div>

                <p className="sidebar-label">MAIN MENU</p>

                <nav className="sidebar-nav">
                    <a href="#dashboard" className="nav-item active">
                        <LayoutDashboard size={19} />
                        <span>Dashboard</span>
                    </a>

                    <a href="#accounts" className="nav-item">
                        <CreditCard size={19} />
                        <span>My Accounts</span>
                    </a>

                    <a href="#transactions" className="nav-item">
                        <History size={19} />
                        <span>Transactions</span>
                    </a>
                </nav>

                <div className="sidebar-bottom">
                    <button className="nav-item logout-button" onClick={handleLogout}>
                        <LogOut size={19} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div>
                        <p className="eyebrow">YOUR FINANCES, SIMPLIFIED</p>
                        <h1>Dashboard</h1>
                        <p className="header-subtitle">
                            Welcome back! Here's your financial overview.
                        </p>
                    </div>

                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <button
                            className="icon-button"
                            onClick={toggleTheme}
                            aria-label="Toggle dark mode"
                            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                        >
                            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
                        </button>

                        <div style={{ position: "relative" }}>
                            <button
                                className="icon-button"
                                aria-label="Notifications"
                                onClick={() => {
                                    setShowNotifications((prev) => !prev);
                                    setHasUnread(false);
                                }}
                                style={{ position: "relative" }}
                            >
                                <Bell size={20} />
                                {hasUnread && notifications.length > 0 && (
                                    <span
                                        style={{
                                            position: "absolute",
                                            top: "9px",
                                            right: "10px",
                                            width: "8px",
                                            height: "8px",
                                            borderRadius: "50%",
                                            backgroundColor: "var(--danger)",
                                        }}
                                    />
                                )}
                            </button>

                            {showNotifications && (
                                <div
                                    style={{
                                        position: "absolute",
                                        right: 0,
                                        top: "52px",
                                        width: "300px",
                                        background: "var(--bg-card)",
                                        border: "1px solid var(--border-color)",
                                        borderRadius: "14px",
                                        boxShadow: "var(--card-shadow)",
                                        padding: "14px",
                                        zIndex: 50,
                                    }}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            marginBottom: "10px",
                                            paddingBottom: "8px",
                                            borderBottom: "1px solid var(--border-color)",
                                        }}
                                    >
                                        <strong style={{ fontSize: "13px", color: "var(--text-primary)" }}>
                                            Notifications
                                        </strong>
                                        <button
                                            type="button"
                                            onClick={() => setShowNotifications(false)}
                                            style={{
                                                background: "transparent",
                                                border: "none",
                                                color: "var(--accent)",
                                                fontSize: "12px",
                                                cursor: "pointer",
                                            }}
                                        >
                                            Close
                                        </button>
                                    </div>

                                    {notifications.length === 0 ? (
                                        <p style={{ margin: "12px 0", fontSize: "12px", color: "var(--text-muted)" }}>
                                            You're all caught up!
                                        </p>
                                    ) : (
                                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                            {notifications.map((item) => (
                                                <div
                                                    key={item.id}
                                                    style={{
                                                        padding: "10px",
                                                        borderRadius: "10px",
                                                        background: "var(--bg-subtle)",
                                                    }}
                                                >
                                                    <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" }}>
                                                        {item.title}
                                                    </div>
                                                    <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
                                                        {item.text}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Balance Card */}
                <section className="balance-card">
                    <div className="balance-top">
                        <div className="balance-label">
                            <Wallet size={19} />
                            <span>Total Balance</span>
                        </div>

                        <button
                            className="balance-toggle"
                            onClick={() => setShowBalance(!showBalance)}
                            aria-label={showBalance ? "Hide balance" : "Show balance"}
                        >
                            {showBalance ? <Eye size={19} /> : <EyeOff size={19} />}
                        </button>
                    </div>

                    <h2 className="total-balance">
                        {loadingAccounts
                            ? "Loading..."
                            : showBalance
                                ? totalBalance.toLocaleString("en-IN", {
                                    style: "currency",
                                    currency: "INR",
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })
                                : "₹ ••••••"}
                    </h2>

                    <p className="balance-note">
                        Your combined account balance
                    </p>

                    <div className="balance-decoration">
                        <div className="balance-circle circle-one" />
                        <div className="balance-circle circle-two" />
                    </div>
                </section>

                {/* Quick Actions */}
                <section className="dashboard-section">
                    <div className="section-heading">
                        <div>
                            <h2>Quick Actions</h2>
                            <p>Manage your money easily.</p>
                        </div>
                    </div>

                    <div className="quick-actions">
                        <button className="action-card" onClick={() => navigate("/accounts")}>
                            <div className="action-icon purple">
                                <Plus size={22} />
                            </div>
                            <span>Create Account</span>
                            <ArrowRight size={17} className="action-arrow" />
                        </button>

                        <button className="action-card" onClick={() => navigate("/deposit")}>
                            <div className="action-icon green">
                                <ArrowDownLeft size={22} />
                            </div>
                            <span>Deposit Money</span>
                            <ArrowRight size={17} className="action-arrow" />
                        </button>

                        <button className="action-card" onClick={() => navigate("/withdraw")}>
                            <div className="action-icon orange">
                                <ArrowUpRight size={22} />
                            </div>
                            <span>Withdraw Money</span>
                            <ArrowRight size={17} className="action-arrow" />
                        </button>

                        <button className="action-card" onClick={() => navigate("/transfer")}>
                            <div className="action-icon blue">
                                <Send size={22} />
                            </div>
                            <span>Transfer Money</span>
                            <ArrowRight size={17} className="action-arrow" />
                        </button>
                    </div>
                </section>

                {/* Accounts and Transactions */}
                <div className="dashboard-grid">
                    <section className="content-card" id="accounts">
                        <div className="card-heading">
                            <div>
                                <h2>My Accounts</h2>
                                <p>Click an account to view its activity</p>
                            </div>
                            <button
                                className="text-button"
                                onClick={() => navigate("/accounts")}
                            >
                                View all <ArrowRight size={15} />
                            </button>
                        </div>

                        {loadingAccounts ? (
                            <div className="empty-state">
                                <h3>Loading your accounts...</h3>
                            </div>
                        ) : accountError ? (
                            <div className="empty-state">
                                <h3>Unable to load accounts</h3>
                                <p>{accountError}</p>
                            </div>
                        ) : accounts.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">
                                    <CreditCard size={25} />
                                </div>
                                <h3>No accounts yet</h3>
                                <p>Create your first account to see it here.</p>
                            </div>
                        ) : (
                            <div className="account-list">
                                {accounts.map((account) => (
                                    <div
                                        className="account-row"
                                        key={account.id}
                                        onClick={() => setSelectedAccountId(account.id)}
                                        style={{
                                            cursor: "pointer",
                                            outline:
                                                selectedAccountId === account.id
                                                    ? "2px solid var(--accent)"
                                                    : "none",
                                            borderRadius: "10px",
                                        }}
                                    >
                                        <div className="account-row-icon">
                                            <CreditCard size={20} />
                                        </div>

                                        <div className="account-details">
                                            <h3>{account.accountHolderName}</h3>
                                            <p>
                                                {account.accountType} · Account ending in{" "}
                                                {String(account.accountNumber).slice(-4)}
                                            </p>
                                        </div>

                                        <strong className="account-balance">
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
                    </section>

                    <section className="content-card" id="transactions">
                        <div className="card-heading">
                            <div>
                                <h2>Recent Activity</h2>
                                <p>Your latest transactions</p>
                            </div>
                            <History size={20} className="muted-icon" />
                        </div>

                        {selectedAccountId ? (
                            <TransactionHistory accountId={selectedAccountId} />
                        ) : (
                            <div className="empty-state">
                                <div className="empty-icon">
                                    <TrendingUp size={25} />
                                </div>
                                <h3>No recent activity</h3>
                                <p>
                                    Your transaction activity will appear here when available.
                                </p>
                            </div>
                        )}
                    </section>
                </div>

                {/* Gemini AI Assistant */}
                <AiAssistant accountId={selectedAccountId} />

                <footer className="dashboard-footer">
                    VaultBank · Secure banking, simplified.
                </footer>
            </main>
        </div>
    );
}