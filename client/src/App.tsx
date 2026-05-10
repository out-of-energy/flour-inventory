import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Products from "./pages/Products";
import Purchases, { NewPurchase, PurchaseDetail } from "./pages/Purchases";
import Sales, { NewSale, SaleDetail } from "./pages/Sales";
import Inventory from "./pages/Inventory";
import Contacts from "./pages/Contacts";
import Stats from "./pages/Stats";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/products" component={Products} />
      <Route path="/purchases" component={Purchases} />
      <Route path="/purchases/new" component={NewPurchase} />
      <Route path="/purchases/:id" component={PurchaseDetail} />
      <Route path="/sales" component={Sales} />
      <Route path="/sales/new" component={NewSale} />
      <Route path="/sales/:id" component={SaleDetail} />
      <Route path="/inventory" component={Inventory} />
      <Route path="/contacts" component={Contacts} />
      <Route path="/contacts/customers" component={Contacts} />
      <Route path="/contacts/suppliers" component={Contacts} />
      <Route path="/stats" component={Stats} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
