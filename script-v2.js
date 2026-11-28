(() => {
  "use strict";

  const catalogRoot = document.getElementById("catalogo");
  const inspirationGrid = document.getElementById("inspirationGrid");
  const selectionPanel = document.getElementById("selectionPanel");
  const selectionList = document.getElementById("selectionList");
  const selectionCount = document.getElementById("selectionCount");
  const openSelection = document.getElementById("openSelection");
  const closeSelection = document.getElementById("closeSelection");
  const clearSelection = document.getElementById("clearSelection");
  const requestButton = document.getElementById("requestButton");
  const pixCheckoutButton = document.getElementById("pixCheckoutButton");
  const pixCustomerEmail = document.getElementById("pixCustomerEmail");
  const pixPaymentPanel = document.getElementById("pixPaymentPanel");
  const pixStatus = document.getElementById("pixStatus");
  const pixQrImage = document.getElementById("pixQrImage");
  const pixCopyCode = document.getElementById("pixCopyCode");
  const copyPixCodeButton = document.getElementById("copyPixCode");
  const pixExpiration = document.getElementById("pixExpiration");
  const pixTicketLink = document.getElementById("pixTicketLink");
  const PIX_ORDER_ENDPOINT = "/estudioluzecor-teste1111/api/create-pix-order.php";
  const PIX_PACKAGE_ID = "fotos-02";
  let pixRequestInProgress = false;
  let pixAttempted = false;
  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCode = document.getElementById("lightboxCode");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const closeLightbox = document.getElementById("closeLightbox");
  const toast = document.getElementById("toast");
  const menuToggle = document.getElementById("menuToggle");
  const primaryNav = document.getElementById("primaryNav");

  const catalog = Array.isArray(window.catalogData) ? window.catalogData : [];
  const selected = new Map();
  let toastTimer;

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
  }

  function setMenu(open) {
    if (!menuToggle || !primaryNav) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    primaryNav.classList.toggle("is-open", open);
  }

  function setPanel(open) {
    if (!selectionPanel) return;
    selectionPanel.classList.toggle("is-open", open);
    selectionPanel.setAttribute("aria-hidden", String(!open));
    if (open) {
      selectionPanel.removeAttribute("inert");
      openSelection?.setAttribute("aria-expanded", "true");
      closeSelection?.focus();
    } else {
      selectionPanel.setAttribute("inert", "");
      openSelection?.setAttribute("aria-expanded", "false");
      openSelection?.focus();
    }
  }

  function setLightbox(open) {
    if (!lightbox) return;
    lightbox.classList.toggle("is-open", open);
    lightbox.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("modal-open", open);
    if (open) closeLightbox?.focus();
  }

  function renderCatalog() {
    if (!catalogRoot) return;
    if (!catalog.length) {
      catalogRoot.innerHTML = '<p class="catalog-error">Não foi possível carregar o catálogo agora. Atualize a página para tentar novamente.</p>';
      return;
    }

    const fragment = document.createDocumentFragment();
    catalog.forEach((collection, index) => {
      const section = document.createElement("section");
      section.className = "collection-section";
      section.id = collection.id || `colecao-${index + 1}`;

      const heading = document.createElement("div");
      heading.className = "collection-heading";
      const copy = document.createElement("div");
      copy.className = "collection-heading-copy";
      const eyebrow = document.createElement("p");
      eyebrow.className = "kicker";
      eyebrow.textContent = collection.eyebrow || collection.code || `COLEÇÃO ${String(index + 1).padStart(2, "0")}`;
      const title = document.createElement("h2");
      title.textContent = collection.name || "Coleção";
      const description = document.createElement("p");
      description.className = "collection-description";
      description.textContent = collection.description || "Escolha as referências que combinam com você.";
      copy.append(eyebrow, title, description);

      const quantity = document.createElement("span");
      quantity.className = "collection-count";
      quantity.textContent = `${Array.isArray(collection.models) ? collection.models.length : 0} estilos`;
      heading.append(copy, quantity);

      const grid = document.createElement("div");
      grid.className = "model-grid";
      (Array.isArray(collection.models) ? collection.models : []).forEach((model) => {
        const card = document.createElement("article");
        card.className = "model-card";
        card.dataset.code = model.code || "";

        const imageButton = document.createElement("button");
        imageButton.className = "model-image-button";
        imageButton.type = "button";
        imageButton.dataset.action = "preview";
        imageButton.setAttribute("aria-label", `Ampliar ${model.title || model.code || "modelo"}`);

        const image = document.createElement("img");
        image.src = model.image || "";
        image.alt = `${model.title || model.code || "Referência"} — ${collection.name || "Estúdio Luz e Cor"}`;
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("error", () => {
          imageButton.classList.add("image-unavailable");
          imageButton.setAttribute("aria-label", "Imagem indisponível");
          image.remove();
          const placeholder = document.createElement("span");
          placeholder.className = "image-placeholder";
          placeholder.textContent = "Imagem indisponível";
          imageButton.append(placeholder);
        }, { once: true });
        imageButton.append(image);

        const info = document.createElement("div");
        info.className = "model-info";
        const code = document.createElement("span");
        code.className = "model-code";
        code.textContent = model.code || "";
        const modelTitle = document.createElement("h3");
        modelTitle.textContent = model.title || "Modelo";
        const modelDescription = document.createElement("p");
        modelDescription.textContent = model.description || "";
        info.append(code, modelTitle, modelDescription);

        const selectButton = document.createElement("button");
        selectButton.className = "model-select";
        selectButton.type = "button";
        selectButton.dataset.action = "select";
        selectButton.textContent = "＋ Adicionar à seleção";
        selectButton.setAttribute("aria-pressed", "false");

        card.append(imageButton, info, selectButton);
        grid.append(card);
      });
      section.append(heading, grid);
      fragment.append(section);
    });
    catalogRoot.replaceChildren(fragment);
  }

  function renderInspirations() {
    if (!inspirationGrid || !catalog.length) return;
    const preferredCodes = ["ELEG-01", "PROF-01", "ROM-01", "LUX-01", "ANIV-01", "GEST-01"];
    const featured = preferredCodes.map((code) => {
      for (const collection of catalog) {
        const model = (collection.models || []).find((item) => item.code === code);
        if (model) return { model, collection };
      }
      return null;
    }).filter(Boolean);

    const fragment = document.createDocumentFragment();
    featured.forEach(({ model, collection }) => {
      const card = document.createElement("a");
      card.className = "inspiration-card";
      card.href = `#${collection.id}`;
      const image = document.createElement("img");
      image.src = model.image || "";
      image.alt = `Referência ${model.title || model.code} da coleção ${collection.name}`;
      image.loading = "lazy";
      image.decoding = "async";
      const caption = document.createElement("span");
      caption.className = "inspiration-caption";
      const category = document.createElement("small");
      category.textContent = collection.name || "Coleção";
      const title = document.createElement("strong");
      title.textContent = model.title || model.code;
      caption.append(category, title);
      card.append(image, caption);
      fragment.append(card);
    });
    inspirationGrid.replaceChildren(fragment);
  }

  function renderSelection() {
    if (!selectionList || !selectionCount) return;
    selectionCount.textContent = String(selected.size);
    openSelection?.setAttribute("aria-label", `Minha seleção: ${selected.size} modelos`);
    if (!selected.size) {
      selectionList.innerHTML = '<p class="empty-selection">Você ainda não selecionou um modelo.</p>';
      if (clearSelection) clearSelection.disabled = true;
      if (requestButton) requestButton.disabled = true;
      if (pixCheckoutButton) pixCheckoutButton.disabled = true;
      return;
    }

    if (clearSelection) clearSelection.disabled = pixAttempted;
    if (requestButton) requestButton.disabled = false;
    if (pixCheckoutButton) pixCheckoutButton.disabled = selected.size !== 2 || pixRequestInProgress || pixAttempted;
    const fragment = document.createDocumentFragment();
    selected.forEach((model) => {
      const item = document.createElement("div");
      item.className = "selection-item";
      const copy = document.createElement("div");
      const code = document.createElement("span");
      code.className = "model-code";
      code.textContent = model.code;
      const title = document.createElement("strong");
      title.textContent = model.title;
      const collection = document.createElement("small");
      collection.textContent = model.collection;
      copy.append(code, title, collection);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-selection";
      remove.dataset.action = "remove";
      remove.dataset.code = model.code;
      remove.setAttribute("aria-label", `Remover ${model.code} da seleção`);
      remove.textContent = "×";
      item.append(copy, remove);
      fragment.append(item);
    });
    selectionList.replaceChildren(fragment);
  }

  function toggleSelection(model, collectionName) {
    if (!model?.code) return;
    if (pixAttempted) {
      showToast("A seleção foi bloqueada após iniciar o pedido Pix. Não altere as referências deste pedido.");
      return;
    }
    if (selected.has(model.code)) {
      selected.delete(model.code);
      showToast(`${model.code} removido da seleção.`);
    } else {
      selected.set(model.code, {
        code: model.code,
        title: model.title || model.code,
        collection: collectionName || "Coleção"
      });
      showToast(`${model.code} adicionado à seleção.`);
    }
    document.querySelectorAll(".model-card").forEach((card) => {
      if (card.dataset.code !== model.code) return;
      const button = card.querySelector('[data-action="select"]');
      const active = selected.has(model.code);
      button?.classList.toggle("is-selected", active);
      button?.setAttribute("aria-pressed", String(active));
      if (button) button.textContent = active ? "✓ Adicionado" : "＋ Adicionar à seleção";
    });
    renderSelection();
  }

  function findModel(code) {
    for (const collection of catalog) {
      const model = (collection.models || []).find((item) => item.code === code);
      if (model) return { model, collection };
    }
    return null;
  }

  function resetPixPanel() {
    if (pixPaymentPanel) pixPaymentPanel.hidden = true;
    if (pixStatus) pixStatus.textContent = "Aguardando criação do pedido Pix.";
    if (pixQrImage) { pixQrImage.hidden = true; pixQrImage.removeAttribute("src"); }
    if (pixCopyCode) pixCopyCode.value = "";
    if (copyPixCodeButton) copyPixCodeButton.disabled = true;
    if (pixExpiration) pixExpiration.textContent = "";
    if (pixTicketLink) { pixTicketLink.hidden = true; pixTicketLink.removeAttribute("href"); }
  }

  function findPixValue(payload, keys) {
    const paymentMethod = payload?.transactions?.payments?.[0]?.payment_method;
    const candidates = [
      payload,
      payload?.data,
      payload?.pix,
      payload?.order,
      payload?.payment_method,
      paymentMethod
    ];
    for (const candidate of candidates) {
      for (const key of keys) {
        const value = candidate?.[key];
        if (typeof value === "string" && value.trim()) return value.trim();
      }
    }
    return "";
  }

  function formatPixExpiration(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return `Validade informada: ${value}`;
    return `Expira em: ${date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`;
  }

  async function createPixOrder() {
    if (pixRequestInProgress) return;
    if (window.location.hostname !== "estudioluzecor-teste1111.rsmtrafegopago.online") {
      showToast("O Pix está habilitado somente no subdomínio de testes.");
      return;
    }
    if (selected.size !== 2) {
      showToast("Para este teste, selecione exatamente 2 referências.");
      return;
    }
    const email = String(pixCustomerEmail?.value || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      pixCustomerEmail?.focus();
      showToast("Informe um e-mail válido para gerar o Pix.");
      return;
    }

    pixRequestInProgress = true;
    pixAttempted = true;
    if (pixCheckoutButton) {
      pixCheckoutButton.disabled = true;
      pixCheckoutButton.textContent = "Gerando Pix…";
    }
    if (pixPaymentPanel) pixPaymentPanel.hidden = false;
    if (pixStatus) pixStatus.textContent = "Criando pedido Pix no ambiente de testes…";
    if (pixQrImage) pixQrImage.hidden = true;
    if (pixCopyCode) pixCopyCode.value = "";
    if (copyPixCodeButton) copyPixCodeButton.disabled = true;
    if (pixTicketLink) pixTicketLink.hidden = true;

    try {
      const response = await fetch(PIX_ORDER_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          package_id: PIX_PACKAGE_ID,
          model_codes: Array.from(selected.keys()),
          email
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = findPixValue(payload, ["message", "error", "detail"]);
        throw new Error(message || `Não foi possível criar o Pix (HTTP ${response.status}).`);
      }

      const qrCode = findPixValue(payload, ["qr_code", "pix_qr_code", "copy_paste", "copy_and_paste"]);
      const qrBase64 = findPixValue(payload, ["qr_code_base64", "pix_qr_code_base64"]);
      const ticketUrl = findPixValue(payload, ["ticket_url", "pix_ticket_url"]);
      const expiresAt = findPixValue(payload, ["expires_at", "pix_expires_at", "expiration_date"]);
      const paymentStatus = findPixValue(payload, ["pix_status", "status"]) || "action_required";
      const orderId = findPixValue(payload, ["order_id", "mercadopago_order_id"]);
      const paymentId = findPixValue(payload, ["payment_id", "pix_payment_id"]);

      if (!qrCode && !qrBase64 && !ticketUrl) {
        throw new Error("O pedido foi respondido, mas o retorno não trouxe os dados do QR Code Pix. Não tente gerar outro pedido agora; procure o atendimento técnico.");
      }

      if (qrBase64 && /^[A-Za-z0-9+/=]+$/.test(qrBase64)) {
        pixQrImage.src = `data:image/png;base64,${qrBase64}`;
        pixQrImage.hidden = false;
      }
      if (pixCopyCode) pixCopyCode.value = qrCode;
      if (copyPixCodeButton) copyPixCodeButton.disabled = !qrCode;
      if (pixExpiration) pixExpiration.textContent = formatPixExpiration(expiresAt);
      if (ticketUrl && /^https:\/\//i.test(ticketUrl)) {
        pixTicketLink.href = ticketUrl;
        pixTicketLink.hidden = false;
      }
      if (pixStatus) {
        pixStatus.textContent = `Pedido criado. Status: ${paymentStatus}. Aguardando confirmação do pagamento.`;
        if (orderId) pixStatus.textContent += ` Pedido: ${orderId}.`;
        if (paymentId) pixStatus.textContent += ` Pagamento: ${paymentId}.`;
      }
      showToast("Pix de teste criado. Nenhuma cobrança real foi feita.");
    } catch (error) {
      if (pixStatus) pixStatus.textContent = error?.message || "Falha ao criar o pedido Pix.";
      showToast("Não foi possível concluir a criação do Pix. Verifique a mensagem na tela.");
    } finally {
      pixRequestInProgress = false;
      if (pixCheckoutButton) {
        pixCheckoutButton.textContent = "Gerar Pix · R$ 29,90";
        pixCheckoutButton.disabled = selected.size !== 2 || pixAttempted;
      }
    }
  }

  async function copyPixCode() {
    const value = String(pixCopyCode?.value || "").trim();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      showToast("Código Pix copiado.");
    } catch {
      pixCopyCode?.focus();
      pixCopyCode?.select();
      const copied = document.execCommand("copy");
      showToast(copied ? "Código Pix copiado." : "Selecione e copie o código Pix.");
    }
  }

  function sendSelectionToWhatsApp() {
    if (!selected.size) return;
    const lines = Array.from(selected.values()).map((model) =>
      `• ${model.code} — ${model.title} (${model.collection})`
    );
    const message = [
      "Olá! Gostaria de solicitar atendimento no Estúdio Luz e Cor.",
      "",
      "Estas são as referências que selecionei:",
      ...lines,
      "",
      "Podem me passar as informações dos pacotes, valores e próximas etapas?"
    ].join("\n");
    const whatsappUrl = `https://wa.me/5548998336779?text=${encodeURIComponent(message)}`;
    const whatsappWindow = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    if (!whatsappWindow) window.location.href = whatsappUrl;
  }

  catalogRoot?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const card = button.closest(".model-card");
    const found = findModel(card?.dataset.code);
    if (!found) return;
    if (button.dataset.action === "select") {
      toggleSelection(found.model, found.collection.name);
    } else if (button.dataset.action === "preview") {
      lightboxImage.src = found.model.image || "";
      lightboxImage.alt = `${found.model.title || found.model.code} — ${found.collection.name}`;
      lightboxCode.textContent = found.model.code || "";
      lightboxTitle.textContent = found.model.title || "";
      setLightbox(true);
    }
  });

  selectionList?.addEventListener("click", (event) => {
    const button = event.target.closest('[data-action="remove"]');
    if (!button) return;
    const found = findModel(button.dataset.code);
    if (found) toggleSelection(found.model, found.collection.name);
  });

  menuToggle?.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });
  primaryNav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  openSelection?.addEventListener("click", () => setPanel(true));
  closeSelection?.addEventListener("click", () => setPanel(false));
  clearSelection?.addEventListener("click", () => {
    if (!selected.size || pixAttempted) return;
    selected.clear();
    resetPixPanel();
    document.querySelectorAll(".model-select").forEach((button) => {
      button.classList.remove("is-selected");
      button.setAttribute("aria-pressed", "false");
      button.textContent = "＋ Adicionar à seleção";
    });
    renderSelection();
    showToast("Sua seleção foi limpa.");
  });
  requestButton?.addEventListener("click", sendSelectionToWhatsApp);
  pixCheckoutButton?.addEventListener("click", createPixOrder);
  copyPixCodeButton?.addEventListener("click", copyPixCode);
  closeLightbox?.addEventListener("click", () => setLightbox(false));
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) setLightbox(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (lightbox?.classList.contains("is-open")) setLightbox(false);
    else if (selectionPanel?.classList.contains("is-open")) setPanel(false);
    else if (primaryNav?.classList.contains("is-open")) setMenu(false);
  });

  const year = document.getElementById("currentYear");
  if (year) year.textContent = String(new Date().getFullYear());
  setMenu(false);
  setPanel(false);
  renderCatalog();
  renderInspirations();
  renderSelection();
  resetPixPanel();
})();