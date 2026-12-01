import React, { useEffect, useState } from "react";
import Cropper from "react-easy-crop";
import logo from "./Screenshot 2026-11-26 142429.png";
import { supabase } from "./supabase";

const ADMIN_EMAIL = "rieksraais@gmail.com";
const WHATSAPP_NUMBER = "260573503571";
const STORAGE_BUCKET = "product-images";
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

// Create a cropped image using the selected crop area.
async function getCroppedImage(imageSrc, pixelCrop, outputType) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = imageSrc;

  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error("Could not load the image."));
  });

  const canvas = document.createElement("canvas");
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not prepare the cropped image.");
  }

  context.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  const supportedTypes = ["image/png", "image/webp", "image/jpeg"];
  const type = supportedTypes.includes(outputType)
    ? outputType
    : "image/jpeg";

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Could not create the cropped image."));
        }
      },
      type,
      0.92
    );
  });
}

function getCroppedFileName(originalName, type) {
  const extension =
    type === "image/png"
      ? "png"
      : type === "image/webp"
        ? "webp"
        : "jpg";

  const baseName = originalName
    ? originalName.replace(/\.[^/.]+$/, "")
    : "product-photo";

  return `${baseName}-cropped.${extension}`;
}

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [productFile, setProductFile] = useState(null);
  const [productPrice, setProductPrice] = useState("");
  const [productName, setProductName] = useState("");
  const [productSaving, setProductSaving] = useState(false);
  const [productError, setProductError] = useState("");
  const [productSuccess, setProductSuccess] = useState("");

  // FILAMENT STATE
  const [filaments, setFilaments] = useState([]);
  const [filamentsLoading, setFilamentsLoading] = useState(true);
  const [adminSection, setAdminSection] = useState("product");

  const [filamentFile, setFilamentFile] = useState(null);
  const [filamentName, setFilamentName] = useState("");
  const [filamentSaving, setFilamentSaving] = useState(false);
  const [filamentError, setFilamentError] = useState("");
  const [filamentSuccess, setFilamentSuccess] = useState("");

  const [editingFilamentId, setEditingFilamentId] = useState(null);
  const [editingFilamentName, setEditingFilamentName] = useState("");
  const [filamentActionId, setFilamentActionId] = useState(null);
  const [filamentEditError, setFilamentEditError] = useState("");

  // Edit price state
  const [editingProductId, setEditingProductId] = useState(null);
  const [editingPrice, setEditingPrice] = useState("");
  const [priceSaving, setPriceSaving] = useState(false);
  const [priceError, setPriceError] = useState("");
  const [priceSuccess, setPriceSuccess] = useState("");

  // Edit product name state
  const [editingNameProductId, setEditingNameProductId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [nameSaving, setNameSaving] = useState(false);
  const [nameError, setNameError] = useState("");
  const [nameErrorProductId, setNameErrorProductId] = useState(null);
  const [nameSuccessId, setNameSuccessId] = useState(null);

  // Replace product photo state
  const [replacingProductId, setReplacingProductId] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [photoErrorProductId, setPhotoErrorProductId] = useState(null);
  const [photoSuccessId, setPhotoSuccessId] = useState(null);

  // Crop editor state
  const [cropImage, setCropImage] = useState(null);
  const [cropFile, setCropFile] = useState(null);
  const [cropMode, setCropMode] = useState(null);
  const [cropProduct, setCropProduct] = useState(null);
  const [cropPosition, setCropPosition] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [cropSaving, setCropSaving] = useState(false);
  const [cropError, setCropError] = useState("");

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error(error.message);
        return;
      }

      setIsAdmin(
        data.session?.user?.email?.toLowerCase() ===
          ADMIN_EMAIL.toLowerCase()
      );
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(
        session?.user?.email?.toLowerCase() ===
          ADMIN_EMAIL.toLowerCase()
      );
    });

    return () => subscription.unsubscribe();
  }, []);

  async function loadProducts() {
    if (!supabase) {
      setProductError("The database connection is not configured.");
      setProductsLoading(false);
      return;
    }

    setProductsLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("id, name, price, image_path");

    if (error) {
      setProductError("Could not load products. Please refresh the page.");
      console.error("Product loading error:", error.message);
    } else {
      setProducts(data || []);
      setProductError("");
    }

    setProductsLoading(false);
  }

  // LOAD FILAMENTS
  async function loadFilaments() {
    if (!supabase) {
      setFilamentsLoading(false);
      return;
    }

    setFilamentsLoading(true);

    const { data, error } = await supabase
      .from("filaments")
      .select("id, name, image_path")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Filament loading error:", error.message);
    } else {
      setFilaments(data || []);
    }

    setFilamentsLoading(false);
  }

  useEffect(() => {
    loadProducts();
    loadFilaments();
  }, []);

  // FILAMENT PHOTO SELECTION
  function handleSelectFilamentPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setFilamentError("");
    setFilamentSuccess("");

    if (!file.type.startsWith("image/")) {
      setFilamentError("Please choose an image file.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setFilamentError("The image must be smaller than 8 MB.");
      return;
    }

    setFilamentFile(file);
  }

  // ADD FILAMENT
  async function handleAddFilament(event) {
    event.preventDefault();

    setFilamentError("");
    setFilamentSuccess("");

    if (!supabase || !isAdmin) {
      setFilamentError("You must be logged in as admin.");
      return;
    }

    if (!filamentFile) {
      setFilamentError("Please choose a filament picture.");
      return;
    }

    setFilamentSaving(true);

    const safeName = filamentFile.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "-"
    );

    const imagePath = `filaments/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(imagePath, filamentFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: filamentFile.type
      });

    if (uploadError) {
      setFilamentError("Could not upload the filament photo. Please try again.");
      console.error("Filament upload error:", uploadError.message);
      setFilamentSaving(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("filaments")
      .insert({
        name: filamentName.trim() || null,
        image_path: imagePath
      });

    if (insertError) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([imagePath]);

      setFilamentError("Could not save the filament. Please try again.");
      console.error("Filament save error:", insertError.message);
      setFilamentSaving(false);
      return;
    }

    setFilamentFile(null);
    setFilamentName("");
    event.target.reset();

    setFilamentSuccess("Filament added successfully!");
    setFilamentSaving(false);

    await loadFilaments();
  }

  // EDIT FILAMENT NAME
  async function handleUpdateFilamentName(event, filament) {
    event.preventDefault();

    if (!supabase || !isAdmin) {
      setFilamentEditError("You must be logged in as admin.");
      return;
    }

    setFilamentActionId(filament.id);
    setFilamentEditError("");

    const newName = editingFilamentName.trim() || null;

    const { data, error } = await supabase
      .from("filaments")
      .update({ name: newName })
      .eq("id", filament.id)
      .select("id")
      .single();

    if (error || !data) {
      setFilamentEditError("Could not update the filament name.");
      console.error(
        "Filament name update error:",
        error?.message || "No filament updated."
      );
      setFilamentActionId(null);
      return;
    }

    setFilaments((current) =>
      current.map((item) =>
        item.id === filament.id
          ? { ...item, name: newName }
          : item
      )
    );

    setEditingFilamentId(null);
    setEditingFilamentName("");
    setFilamentActionId(null);
  }

  // REPLACE FILAMENT PHOTO
  async function handleReplaceFilamentPhoto(event, filament) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setFilamentEditError("");

    if (!file.type.startsWith("image/")) {
      setFilamentEditError("Please choose an image file.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setFilamentEditError("The image must be smaller than 8 MB.");
      return;
    }

    if (!supabase || !isAdmin) {
      setFilamentEditError("You must be logged in as admin.");
      return;
    }

    setFilamentActionId(filament.id);

    const safeName = file.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "-"
    );

    const newImagePath = `filaments/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(newImagePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type
      });

    if (uploadError) {
      setFilamentEditError("Could not upload the replacement photo.");
      console.error("Filament photo upload error:", uploadError.message);
      setFilamentActionId(null);
      return;
    }

    const { data, error: updateError } = await supabase
      .from("filaments")
      .update({ image_path: newImagePath })
      .eq("id", filament.id)
      .select("id")
      .single();

    if (updateError || !data) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([newImagePath]);

      setFilamentEditError("Could not update the filament photo.");
      console.error(
        "Filament photo update error:",
        updateError?.message || "No filament updated."
      );
      setFilamentActionId(null);
      return;
    }

    setFilaments((current) =>
      current.map((item) =>
        item.id === filament.id
          ? { ...item, image_path: newImagePath }
          : item
      )
    );

    if (filament.image_path) {
      const { error: cleanupError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([filament.image_path]);

      if (cleanupError) {
        console.error("Old filament photo cleanup error:", cleanupError.message);
      }
    }

    setFilamentActionId(null);
  }

  // DELETE FILAMENT
  async function handleDeleteFilament(filament) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this filament?"
    );

    if (!confirmed) return;

    if (!supabase || !isAdmin) {
      setFilamentEditError("You must be logged in as admin.");
      return;
    }

    setFilamentActionId(filament.id);
    setFilamentEditError("");

    const { error } = await supabase
      .from("filaments")
      .delete()
      .eq("id", filament.id);

    if (error) {
      setFilamentEditError("Could not delete the filament.");
      console.error("Filament deletion error:", error.message);
      setFilamentActionId(null);
      return;
    }

    if (filament.image_path) {
      const { error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([filament.image_path]);

      if (storageError) {
        console.error("Filament image cleanup error:", storageError.message);
      }
    }

    setFilaments((current) =>
      current.filter((item) => item.id !== filament.id)
    );

    setEditingFilamentId(null);
    setFilamentActionId(null);
  }

  // Open the crop editor for a newly selected image.
  function openCropEditor(file, mode, product = null) {
    if (!file.type.startsWith("image/")) {
      if (mode === "add") {
        setProductError("Please choose an image file.");
      } else {
        setPhotoError("Please choose an image file.");
        setPhotoErrorProductId(product?.id ?? null);
      }
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      if (mode === "add") {
        setProductError("The image must be smaller than 8 MB.");
      } else {
        setPhotoError("The image must be smaller than 8 MB.");
        setPhotoErrorProductId(product?.id ?? null);
      }
      return;
    }

    setCropImage(URL.createObjectURL(file));
    setCropFile(file);
    setCropMode(mode);
    setCropProduct(product);
    setCropPosition({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setCropError("");
  }

  function handleSelectProductPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setProductError("");
    setProductSuccess("");
    setProductFile(null);

    openCropEditor(file, "add");
  }

  function handleSelectReplacementPhoto(event, product) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setPhotoError("");
    setPhotoErrorProductId(null);
    setPhotoSuccessId(null);

    openCropEditor(file, "replace", product);
  }

  // Open the crop editor using a photo already stored in Supabase.
  function openExistingPhotoCrop(product) {
    if (!supabase || !isAdmin) return;

    setCropImage(getImageUrl(product.image_path));
    setCropFile(null);
    setCropMode("existing");
    setCropProduct(product);
    setCropPosition({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setCropError("");
  }

  function closeCropEditor() {
    if (cropImage?.startsWith("blob:")) {
      URL.revokeObjectURL(cropImage);
    }

    setCropImage(null);
    setCropFile(null);
    setCropMode(null);
    setCropProduct(null);
    setCropPosition({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setCropError("");
  }

  function handleCropComplete(_area, croppedPixels) {
    setCroppedAreaPixels(croppedPixels);
  }

  // Upload a cropped photo and safely update the selected product.
  async function uploadReplacementPhoto(file, product) {
    if (!supabase || !isAdmin) {
      setPhotoError("You must be logged in as admin to replace photos.");
      setPhotoErrorProductId(product.id);
      return false;
    }

    setReplacingProductId(product.id);
    setPhotoError("");
    setPhotoErrorProductId(null);
    setPhotoSuccessId(null);

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const newImagePath = `${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(newImagePath, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) {
      setPhotoError("Could not upload the new photo. Please try again.");
      setPhotoErrorProductId(product.id);
      console.error("Replacement image upload error:", uploadError.message);
      setReplacingProductId(null);
      return false;
    }

    const { data, error: updateError } = await supabase
      .from("products")
      .update({ image_path: newImagePath })
      .eq("id", product.id)
      .select("id")
      .single();

    if (updateError || !data) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([newImagePath]);

      setPhotoError("Could not update the product photo. Please try again.");
      setPhotoErrorProductId(product.id);
      console.error(
        "Product photo update error:",
        updateError?.message || "No product updated."
      );
      setReplacingProductId(null);
      return false;
    }

    setProducts((currentProducts) =>
      currentProducts.map((item) =>
        item.id === product.id
          ? { ...item, image_path: newImagePath }
          : item
      )
    );

    // Remove the old photo only after the new photo has been saved.
    if (product.image_path) {
      const { error: cleanupError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([product.image_path]);

      if (cleanupError) {
        console.error("Old image cleanup error:", cleanupError.message);
      }
    }

    setPhotoError("");
    setPhotoErrorProductId(null);
    setPhotoSuccessId(product.id);
    setReplacingProductId(null);

    window.setTimeout(() => {
      setPhotoSuccessId((currentId) =>
        currentId === product.id ? null : currentId
      );
    }, 3000);

    return true;
  }

  // Save the selected crop.
  async function saveCrop() {
    if (!cropImage || !croppedAreaPixels || !cropMode) {
      setCropError("Please position your photo before saving.");
      return;
    }

    setCropSaving(true);
    setCropError("");

    try {
      const outputType = cropFile?.type || "image/jpeg";

      const blob = await getCroppedImage(
        cropImage,
        croppedAreaPixels,
        outputType
      );

      if (blob.size > MAX_IMAGE_SIZE) {
        setCropError(
          "The cropped photo is still larger than 8 MB. Please use a smaller image."
        );
        setCropSaving(false);
        return;
      }

      const fileName = getCroppedFileName(
        cropFile?.name || `product-${cropProduct?.id || "photo"}`,
        blob.type
      );

      const croppedFile = new File([blob], fileName, {
        type: blob.type
      });

      if (cropMode === "add") {
        setProductFile(croppedFile);
        setProductError("");
        closeCropEditor();
        setCropSaving(false);
        return;
      }

      const success = await uploadReplacementPhoto(
        croppedFile,
        cropProduct
      );

      if (success) {
        closeCropEditor();
      }
    } catch (error) {
      console.error("Crop error:", error);
      setCropError(
        error.message || "Could not crop the photo. Please try again."
      );
    }

    setCropSaving(false);
  }

  async function handleLogin(event) {
    event.preventDefault();
    setError("");

    if (!supabase) {
      setError("The login service is not configured.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password
    });

    setLoading(false);

    if (error) {
      setError("Incorrect password. Please try again.");
      return;
    }

    setIsAdmin(true);
    setShowLogin(false);
    setPassword("");
  }

  async function handleLogout() {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Could not log out. Please try again.");
      return;
    }

    setIsAdmin(false);
    setShowLogin(false);
    setEditingProductId(null);
    setEditingNameProductId(null);
    setEditingFilamentId(null);
    closeCropEditor();
  }

  async function handleAddProduct(event) {
    event.preventDefault();

    setProductError("");
    setProductSuccess("");

    if (!supabase) {
      setProductError("The database connection is not configured.");
      return;
    }

    if (!productFile) {
      setProductError("Please choose and crop a product picture.");
      return;
    }

    const price = Number(productPrice);

    if (!Number.isFinite(price) || price <= 0) {
      setProductError("Please enter a valid price greater than zero.");
      return;
    }

    if (!productFile.type.startsWith("image/")) {
      setProductError("Please choose an image file.");
      return;
    }

    if (productFile.size > MAX_IMAGE_SIZE) {
      setProductError("The image must be smaller than 8 MB.");
      return;
    }

    setProductSaving(true);

    const safeName = productFile.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "-"
    );

    const imagePath = `${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(imagePath, productFile, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) {
      setProductError("Could not upload the picture. Please try again.");
      console.error("Image upload error:", uploadError.message);
      setProductSaving(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("products")
      .insert({
        name: productName.trim() || null,
        price,
        image_path: imagePath
      });

    if (insertError) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([imagePath]);

      setProductError("Could not save the product. Please try again.");
      console.error("Product save error:", insertError.message);
      setProductSaving(false);
      return;
    }

    setProductFile(null);
    setProductPrice("");
    setProductName("");
    event.target.reset();

    setProductSuccess("Product added successfully!");
    setProductSaving(false);

    await loadProducts();
  }

  function startEditingPrice(product) {
    setEditingProductId(product.id);
    setEditingPrice(String(product.price));
    setPriceError("");
    setPriceSuccess("");
  }

  function cancelEditingPrice() {
    setEditingProductId(null);
    setEditingPrice("");
    setPriceError("");
  }

  async function handleUpdatePrice(event, product) {
    event.preventDefault();

    if (!supabase || !isAdmin) {
      setPriceError("You must be logged in as admin to edit prices.");
      return;
    }

    const price = Number(editingPrice);

    if (!Number.isFinite(price) || price <= 0) {
      setPriceError("Please enter a valid price greater than zero.");
      return;
    }

    setPriceSaving(true);
    setPriceError("");
    setPriceSuccess("");

    const { data, error } = await supabase
      .from("products")
      .update({ price })
      .eq("id", product.id)
      .select("id")
      .single();

    if (error || !data) {
      setPriceError("Could not update the price. Please try again.");
      console.error(
        "Price update error:",
        error?.message || "No product updated."
      );
      setPriceSaving(false);
      return;
    }

    setProducts((currentProducts) =>
      currentProducts.map((item) =>
        item.id === product.id
          ? { ...item, price }
          : item
      )
    );

    setEditingProductId(null);
    setEditingPrice("");
    setPriceSuccess("Price updated successfully!");
    setPriceSaving(false);
  }

  function startEditingName(product) {
    setEditingNameProductId(product.id);
    setEditingName(product.name || "");
    setNameError("");
    setNameErrorProductId(null);
    setNameSuccessId(null);
  }

  function cancelEditingName() {
    setEditingNameProductId(null);
    setEditingName("");
    setNameError("");
    setNameErrorProductId(null);
  }

  async function handleUpdateName(event, product) {
    event.preventDefault();

    if (!supabase || !isAdmin) {
      setNameError("You must be logged in as admin to edit names.");
      setNameErrorProductId(product.id);
      return;
    }

    setNameSaving(true);
    setNameError("");
    setNameErrorProductId(null);

    const newName = editingName.trim() || null;

    const { data, error } = await supabase
      .from("products")
      .update({ name: newName })
      .eq("id", product.id)
      .select("id")
      .single();

    if (error || !data) {
      setNameError("Could not update the name. Please try again.");
      setNameErrorProductId(product.id);
      console.error(
        "Name update error:",
        error?.message || "No product updated."
      );
      setNameSaving(false);
      return;
    }

    setProducts((currentProducts) =>
      currentProducts.map((item) =>
        item.id === product.id
          ? { ...item, name: newName }
          : item
      )
    );

    setEditingNameProductId(null);
    setEditingName("");
    setNameSuccessId(product.id);
    setNameSaving(false);

    window.setTimeout(() => {
      setNameSuccessId((currentId) =>
        currentId === product.id ? null : currentId
      );
    }, 3000);
  }

  async function handleDeleteProduct(product) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this product?"
    );

    if (!confirmed) return;

    setProductError("");
    setProductSuccess("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      setProductError("Could not delete the product.");
      console.error("Product deletion error:", error.message);
      return;
    }

    if (product.image_path) {
      const { error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([product.image_path]);

      if (storageError) {
        console.error("Image cleanup error:", storageError.message);
      }
    }

    setProductSuccess("Product removed.");
    await loadProducts();
  }

  function getImageUrl(imagePath) {
    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(imagePath);

    return data.publicUrl;
  }

  return (
    <main className={darkMode ? "app dark" : "app light"}>
      <header className="header">
        <div className="brand">
          <img
            src={logo}
            alt="M+J 3D Printing"
            style={{
              width: "90px",
              height: "66px",
              objectFit: "contain"
            }}
          />
          <span>M+J 3D Printing</span>
        </div>

        <div className="header-actions">
          <button
            className="theme-button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle colour theme"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>

          {isAdmin ? (
            <button className="login-button" onClick={handleLogout}>
              Log Out
            </button>
          ) : (
            <button
              className="login-button"
              onClick={() => {
                setShowLogin(!showLogin);
                setError("");
              }}
            >
              Admin Login
            </button>
          )}
        </div>
      </header>

      <section className="intro">
        <p>TURNING IDEAS INTO REALITY.</p>
      </section>

      {showLogin && !isAdmin && (
        <section className="login-panel">
          <h2>Admin Login</h2>

          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Log In"}
            </button>
          </form>

          {error && (
            <p className="admin-error" role="alert">{error}</p>
          )}

          <button onClick={() => setShowLogin(false)}>
            Close
          </button>
        </section>
      )}

      {isAdmin && (
        <section className="admin-dashboard">
          <div className="admin-heading">
            <h1>Welcome, Admin!</h1>
            <p>Manage your M+J 3D Printing products here.</p>
          </div>

          <div className="admin-mode-switch">
            <button
              type="button"
              className={
                adminSection === "product"
                  ? "admin-primary-button"
                  : "admin-secondary-button"
              }
              onClick={() => setAdminSection("product")}
            >
              Add Product
            </button>

            <button
              type="button"
              className={
                adminSection === "filament"
                  ? "admin-primary-button"
                  : "admin-secondary-button"
              }
              onClick={() => setAdminSection("filament")}
            >
              Add Filament
            </button>
          </div>

          {adminSection === "product" && (
            <section className="admin-section">
              <h2>Add a Product</h2>

              <p className="admin-section-description">
                Choose and crop a picture, enter its price, and optionally give it a name.
              </p>

              <form
                className="product-upload-form"
                onSubmit={handleAddProduct}
              >
                <label className="product-field-label">
                  Product picture
                  <input
                    className="admin-input"
                    type="file"
                    accept="image/*"
                    onChange={handleSelectProductPhoto}
                  />
                </label>

                {productFile && (
                  <div className="selected-photo">
                    <p className="admin-section-description">
                      Cropped picture ready: {productFile.name}
                    </p>
                    <button
                      className="admin-secondary-button"
                      type="button"
                      onClick={() => {
                        setProductFile(null);
                        setProductError("Please choose and crop a product picture.");
                      }}
                    >
                      Remove selected picture
                    </button>
                  </div>
                )}

                <label className="product-field-label">
                  Product name (optional)
                  <input
                    className="admin-input"
                    type="text"
                    placeholder="e.g. Custom Keychain"
                    value={productName}
                    onChange={(event) =>
                      setProductName(event.target.value)
                    }
                  />
                </label>

                <label className="product-field-label">
                  Price (ZMW)
                  <input
                    className="admin-input"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 150"
                    value={productPrice}
                    onChange={(event) =>
                      setProductPrice(event.target.value)
                    }
                    required
                  />
                </label>

                <button
                  className="admin-primary-button"
                  type="submit"
                  disabled={productSaving}
                >
                  {productSaving ? "Uploading..." : "+ Add Product"}
                </button>
              </form>

              {productError && (
                <p className="admin-error" role="alert">
                  {productError}
                </p>
              )}

              {productSuccess && (
                <p className="admin-success" role="status">
                  {productSuccess}
                </p>
              )}
            </section>
          )}

          {adminSection === "filament" && (
            <section className="admin-section">
              <h2>Add a Filament Colour</h2>

              <p className="admin-section-description">
                Upload a photo of a filament colour. Giving it a name is optional.
              </p>

              <form
                className="product-upload-form"
                onSubmit={handleAddFilament}
              >
                <label className="product-field-label">
                  Filament picture
                  <input
                    className="admin-input"
                    type="file"
                    accept="image/*"
                    onChange={handleSelectFilamentPhoto}
                  />
                </label>

                {filamentFile && (
                  <div className="selected-photo">
                    <p className="admin-section-description">
                      Selected picture: {filamentFile.name}
                    </p>

                    <button
                      className="admin-secondary-button"
                      type="button"
                      onClick={() => setFilamentFile(null)}
                    >
                      Remove selected picture
                    </button>
                  </div>
                )}

                <label className="product-field-label">
                  Filament name (optional)
                  <input
                    className="admin-input"
                    type="text"
                    placeholder="e.g. Ocean Blue"
                    value={filamentName}
                    onChange={(event) =>
                      setFilamentName(event.target.value)
                    }
                  />
                </label>

                <button
                  className="admin-primary-button"
                  type="submit"
                  disabled={filamentSaving}
                >
                  {filamentSaving ? "Uploading..." : "+ Add Filament"}
                </button>
              </form>

              {filamentError && (
                <p className="admin-error" role="alert">
                  {filamentError}
                </p>
              )}

              {filamentSuccess && (
                <p className="admin-success" role="status">
                  {filamentSuccess}
                </p>
              )}
            </section>
          )}
        </section>
      )}

      {/* FILAMENT COLOURS */}
      <section className="filament-section">
        <h2>Filament Colors</h2>

        {filamentsLoading ? (
          <p className="filament-empty">Loading filament colours...</p>
        ) : filaments.length === 0 ? (
          <p className="filament-empty">
            Our filament colours will appear here soon.
          </p>
        ) : (
          <div className="filament-grid">
            {filaments.map((filament) => (
              <article className="filament-card" key={filament.id}>
                <img
                  className="filament-image"
                  src={getImageUrl(filament.image_path)}
                  alt={filament.name || "Filament colour"}
                  loading="lazy"
                />

                {editingFilamentId === filament.id ? (
                  <form
                    className="filament-edit-form"
                    onSubmit={(event) =>
                      handleUpdateFilamentName(event, filament)
                    }
                  >
                    <label className="product-field-label">
                      Filament name
                      <input
                        className="admin-input"
                        type="text"
                        placeholder="Leave blank for no name"
                        value={editingFilamentName}
                        onChange={(event) =>
                          setEditingFilamentName(event.target.value)
                        }
                      />
                    </label>

                    <button
                      className="admin-primary-button"
                      type="submit"
                      disabled={filamentActionId === filament.id}
                    >
                      Save Name
                    </button>

                    <button
                      className="admin-secondary-button"
                      type="button"
                      onClick={() => {
                        setEditingFilamentId(null);
                        setEditingFilamentName("");
                        setFilamentEditError("");
                      }}
                      disabled={filamentActionId === filament.id}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  filament.name && (
                    <p className="filament-name">{filament.name}</p>
                  )
                )}

                {isAdmin && (
                  <div className="filament-admin-actions">
                    {editingFilamentId !== filament.id && (
                      <button
                        className="admin-secondary-button"
                        type="button"
                        onClick={() => {
                          setEditingFilamentId(filament.id);
                          setEditingFilamentName(filament.name || "");
                          setFilamentEditError("");
                        }}
                        disabled={filamentActionId === filament.id}
                      >
                        Edit Name
                      </button>
                    )}

                    <label className="admin-secondary-button replace-photo-button">
                      {filamentActionId === filament.id
                        ? "Working..."
                        : "Replace Photo"}
                      <input
                        className="replace-photo-input"
                        type="file"
                        accept="image/*"
                        disabled={filamentActionId !== null}
                        onChange={(event) =>
                          handleReplaceFilamentPhoto(event, filament)
                        }
                      />
                    </label>

                    <button
                      className="admin-delete-button"
                      type="button"
                      onClick={() => handleDeleteFilament(filament)}
                      disabled={filamentActionId !== null}
                    >
                      Delete Filament
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {filamentEditError && (
          <p className="admin-error" role="alert">
            {filamentEditError}
          </p>
        )}
      </section>

      {/* PRODUCT CATALOGUE */}
      <section className="catalogue">
        <h2 className="catalogue-heading">Catalogue</h2>

        {productsLoading ? (
          <p className="admin-empty">Loading products...</p>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">◇</div>
            <h2>Something exciting is being created!</h2>
            <p>
              Our catalogue is getting ready.
              Check back soon!
            </p>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <article className="product-card" key={product.id}>
                <img
                  className="product-image"
                  src={getImageUrl(product.image_path)}
                  alt={product.name || "3D printed product"}
                  loading="lazy"
                />

                {product.name && (
                  <h3 className="product-name">
                    {product.name}
                  </h3>
                )}

                <p className="product-price">
                  K{Number(product.price).toLocaleString("en-ZM")}
                </p>

                <a
                  className="product-order-button"
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Order on WhatsApp
                </a>

                {isAdmin && (
                  <div className="product-admin-actions">

                    {/* EDIT PRODUCT NAME */}
                    {editingNameProductId === product.id ? (
                      <form
                        className="product-edit-form"
                        onSubmit={(event) =>
                          handleUpdateName(event, product)
                        }
                      >
                        <label>
                          Edit Product Name
                          <input
                            className="admin-input"
                            type="text"
                            placeholder="Leave blank to remove the name"
                            value={editingName}
                            onChange={(event) =>
                              setEditingName(event.target.value)
                            }
                          />
                        </label>

                        {nameError &&
                          nameErrorProductId === product.id && (
                            <p className="admin-error" role="alert">
                              {nameError}
                            </p>
                          )}

                        <div className="product-edit-actions">
                          <button
                            className="admin-primary-button"
                            type="submit"
                            disabled={nameSaving}
                          >
                            {nameSaving ? "Saving..." : "Save Name"}
                          </button>

                          <button
                            className="admin-secondary-button"
                            type="button"
                            onClick={cancelEditingName}
                            disabled={nameSaving}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="admin-secondary-button"
                        onClick={() => startEditingName(product)}
                      >
                        Edit Name
                      </button>
                    )}

                    {nameSuccessId === product.id && (
                      <p className="admin-success" role="status">
                        Name updated successfully!
                      </p>
                    )}

                    {/* EDIT PRICE */}
                    {editingProductId === product.id ? (
                      <form
                        className="product-edit-form"
                        onSubmit={(event) =>
                          handleUpdatePrice(event, product)
                        }
                      >
                        <label>
                          Edit Price (ZMW)
                          <input
                            className="admin-input"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={editingPrice}
                            onChange={(event) =>
                              setEditingPrice(event.target.value)
                            }
                            required
                          />
                        </label>

                        {priceError && (
                          <p className="admin-error" role="alert">
                            {priceError}
                          </p>
                        )}

                        <div className="product-edit-actions">
                          <button
                            className="admin-primary-button"
                            type="submit"
                            disabled={priceSaving}
                          >
                            {priceSaving ? "Saving..." : "Save Price"}
                          </button>

                          <button
                            className="admin-secondary-button"
                            type="button"
                            onClick={cancelEditingPrice}
                            disabled={priceSaving}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="admin-secondary-button"
                        onClick={() => startEditingPrice(product)}
                      >
                        Edit Price
                      </button>
                    )}

                    {/* CROP EXISTING PHOTO */}
                    <button
                      className="admin-secondary-button"
                      type="button"
                      onClick={() => openExistingPhotoCrop(product)}
                      disabled={replacingProductId !== null}
                    >
                      Crop Photo
                    </button>

                    {/* REPLACE PHOTO */}
                    <label className="admin-secondary-button replace-photo-button">
                      {replacingProductId === product.id
                        ? "Uploading Photo..."
                        : "Replace Photo"}
                      <input
                        className="replace-photo-input"
                        type="file"
                        accept="image/*"
                        disabled={replacingProductId !== null}
                        onChange={(event) =>
                          handleSelectReplacementPhoto(event, product)
                        }
                      />
                    </label>

                    {photoError && photoErrorProductId === product.id && (
                      <p className="admin-error" role="alert">
                        {photoError}
                      </p>
                    )}

                    {photoSuccessId === product.id && (
                      <p className="admin-success" role="status">
                        Photo updated successfully!
                      </p>
                    )}

                    <button
                      className="admin-delete-button"
                      onClick={() => handleDeleteProduct(product)}
                    >
                      Delete Product
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* PHOTO CROP EDITOR */}
      {cropImage && (
        <div
          className="crop-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crop-modal-title"
        >
          <section className="crop-modal">
            <h2 id="crop-modal-title">Crop Your Photo</h2>

            <p className="crop-instructions">
              Drag the photo to position it. Use the slider to zoom in or out.
            </p>

            <div className="crop-container">
              <Cropper
                image={cropImage}
                crop={cropPosition}
                zoom={zoom}
                aspect={1}
                onCropChange={setCropPosition}
                onZoomChange={setZoom}
                onCropComplete={handleCropComplete}
                restrictPosition={false}
              />
            </div>

            <div className="crop-zoom-control">
              <label htmlFor="crop-zoom">Zoom</label>
              <input
                id="crop-zoom"
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
              />
              <span>{zoom.toFixed(1)}×</span>
            </div>

            {cropError && (
              <p className="admin-error" role="alert">
                {cropError}
              </p>
            )}

            <div className="crop-modal-actions">
              <button
                className="admin-secondary-button"
                type="button"
                onClick={closeCropEditor}
                disabled={cropSaving}
              >
                Cancel
              </button>

              <button
                className="admin-primary-button"
                type="button"
                onClick={saveCrop}
                disabled={cropSaving}
              >
                {cropSaving
                  ? "Saving..."
                  : cropMode === "add"
                    ? "Use Cropped Photo"
                    : "Save Crop"}
              </button>
            </div>
          </section>
        </div>
      )}

      <div className="contact-area">
        <p>Have an idea? We'd love to hear about it.</p>
        <span>Turning Ideas Into Reality.</span>
      </div>
    </main>
  );
}