package in.redream.ally;

import android.os.Handler;
import android.os.Looper;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "AllyBilling")
public class AllyBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private static final List<String> PRODUCT_IDS = Arrays.asList("ally_pro", "ally_max", "ally_ultra");

    private BillingClient billingClient;
    private final Map<String, ProductDetails> productCache = new ConcurrentHashMap<>();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean isConnecting = false;

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(
                        PendingPurchasesParams.newBuilder()
                                .enableOneTimeProducts()
                                .enablePrepaidPlans()
                                .build()
                )
                .build();
        connectIfNeeded(null, null);
    }

    private void connectIfNeeded(@Nullable Runnable onReady, @Nullable Runnable onError) {
        if (billingClient == null) {
            if (onError != null) onError.run();
            return;
        }
        if (billingClient.isReady()) {
            if (onReady != null) onReady.run();
            return;
        }
        if (isConnecting) {
            mainHandler.postDelayed(() -> {
                if (billingClient != null && billingClient.isReady()) {
                    if (onReady != null) onReady.run();
                } else if (onError != null) {
                    onError.run();
                }
            }, 600);
            return;
        }
        isConnecting = true;
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                isConnecting = false;
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    if (onReady != null) onReady.run();
                } else {
                    if (onError != null) onError.run();
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                isConnecting = false;
            }
        });
    }

    private void queryAllProducts(@Nullable Runnable onDone) {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : PRODUCT_IDS) {
            products.add(
                    QueryProductDetailsParams.Product.newBuilder()
                            .setProductId(id)
                            .setProductType(BillingClient.ProductType.SUBS)
                            .build()
            );
        }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(products)
                .build();

        billingClient.queryProductDetailsAsync(params, (billingResult, queryProductDetailsResult) -> {
            if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && queryProductDetailsResult != null) {
                List<ProductDetails> detailsList = queryProductDetailsResult.getProductDetailsList();
                for (ProductDetails details : detailsList) {
                    productCache.put(details.getProductId(), details);
                }
            }
            if (onDone != null) onDone.run();
        });
    }

    @PluginMethod
    public void getPrices(PluginCall call) {
        connectIfNeeded(
                () -> queryAllProducts(() -> {
                    JSObject prices = new JSObject();
                    for (String id : PRODUCT_IDS) {
                        ProductDetails details = productCache.get(id);
                        String formatted = extractMonthlyPrice(details);
                        if (formatted != null) {
                            prices.put(id, formatted);
                        }
                    }
                    call.resolve(prices);
                }),
                () -> call.resolve(new JSObject())
        );
    }

    @PluginMethod
    public void launch(PluginCall call) {
        String productId = call.getString("productId");
        String basePlanId = call.getString("basePlanId", "monthly");
        if (productId == null || productId.isEmpty()) {
            call.reject("missing_product_id");
            return;
        }

        connectIfNeeded(
                () -> {
                    ProductDetails cached = productCache.get(productId);
                    if (cached != null) {
                        launchWithDetails(cached, basePlanId, call);
                    } else {
                        queryAllProducts(() -> {
                            ProductDetails fresh = productCache.get(productId);
                            if (fresh == null) {
                                call.reject("product_not_found");
                                notifyResult("error", "Product unavailable on Google Play");
                                return;
                            }
                            launchWithDetails(fresh, basePlanId, call);
                        });
                    }
                },
                () -> {
                    call.reject("billing_unavailable");
                    notifyResult("error", "Google Play Billing is unavailable");
                }
        );
    }

    private void launchWithDetails(ProductDetails details, String basePlanId, PluginCall call) {
        String offerToken = findOfferToken(details, basePlanId);
        if (offerToken == null) {
            call.reject("offer_not_found");
            notifyResult("error", "Subscription plan unavailable");
            return;
        }

        List<BillingFlowParams.ProductDetailsParams> productParams = new ArrayList<>();
        productParams.add(
                BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .setOfferToken(offerToken)
                        .build()
        );

        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(productParams)
                .build();

        mainHandler.post(() -> {
            if (getActivity() == null) {
                call.reject("no_activity");
                return;
            }
            BillingResult launchResult = billingClient.launchBillingFlow(getActivity(), flowParams);
            if (launchResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                call.resolve();
            } else {
                call.reject("launch_failed_" + launchResult.getResponseCode());
                notifyResult("error", launchResult.getDebugMessage());
            }
        });
    }

    @PluginMethod
    public void restore(PluginCall call) {
        connectIfNeeded(
                () -> {
                    QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                            .setProductType(BillingClient.ProductType.SUBS)
                            .build();
                    billingClient.queryPurchasesAsync(params, (billingResult, purchases) -> {
                        if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK
                                && purchases != null && !purchases.isEmpty()) {
                            for (Purchase p : purchases) {
                                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                                    String prodId = p.getProducts().isEmpty() ? "" : p.getProducts().get(0);
                                    verifyInWeb(p.getPurchaseToken(), prodId);
                                    call.resolve();
                                    return;
                                }
                            }
                        }
                        notifyResult("cancelled", null);
                        call.resolve();
                    });
                },
                () -> {
                    notifyResult("error", "Google Play Billing is unavailable");
                    call.resolve();
                }
        );
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, @Nullable List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            notifyResult("cancelled", null);
            return;
        }
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase p : purchases) {
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    String prodId = p.getProducts().isEmpty() ? "" : p.getProducts().get(0);
                    verifyInWeb(p.getPurchaseToken(), prodId);
                    return;
                }
            }
            notifyResult("cancelled", null);
            return;
        }
        notifyResult("error", result.getDebugMessage());
    }

    private void verifyInWeb(String purchaseToken, String productId) {
        String js = "window.__allyVerifyPlayPurchase?.("
                + JSONObject.quote(purchaseToken) + ","
                + JSONObject.quote(productId) + ")";
        evalOnWebView(js);
    }

    private void notifyResult(String status, @Nullable String message) {
        StringBuilder sb = new StringBuilder("window.onAllyPurchaseResult?.({status:");
        sb.append(JSONObject.quote(status));
        if (message != null && !message.isEmpty()) {
            sb.append(",message:").append(JSONObject.quote(message));
        }
        sb.append("})");
        evalOnWebView(sb.toString());
    }

    private void evalOnWebView(String js) {
        mainHandler.post(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    @Nullable
    private static String findOfferToken(ProductDetails details, String basePlanId) {
        List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
        if (offers == null || offers.isEmpty()) return null;
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            if (basePlanId.equals(offer.getBasePlanId())) {
                return offer.getOfferToken();
            }
        }
        return offers.get(0).getOfferToken();
    }

    @Nullable
    private static String extractMonthlyPrice(@Nullable ProductDetails details) {
        if (details == null) return null;
        List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
        if (offers == null || offers.isEmpty()) return null;
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            if ("monthly".equals(offer.getBasePlanId())) {
                List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
                if (!phases.isEmpty()) {
                    return phases.get(phases.size() - 1).getFormattedPrice();
                }
            }
        }
        List<ProductDetails.PricingPhase> fallbackPhases = offers.get(0).getPricingPhases().getPricingPhaseList();
        return fallbackPhases.isEmpty() ? null : fallbackPhases.get(fallbackPhases.size() - 1).getFormattedPrice();
    }
}
