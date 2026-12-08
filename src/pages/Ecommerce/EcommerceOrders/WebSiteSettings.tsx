import React, { useEffect, useState, useMemo, useCallback , useRef} from "react";
import {
    Card,
    CardBody,
    Col,
    Container,
    CardHeader,
    Row,
    Modal,
    ModalHeader,
    Form,
    ModalBody,
    Label,
    Input,
    FormFeedback,
    Badge,
    InputGroup,
    Table,
    Dropdown,
    DropdownToggle,
    DropdownMenu,
    Button,
    DropdownItem,
    Spinner
} from "reactstrap";
import BreadCrumb from "../../../Components/Common/BreadCrumb";
import TableContainer from "../../../Components/Common/TableContainer";
import Loader from "../../../Components/Common/Loader";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import * as Yup from "yup";
import { useFormik } from "formik";
import {
    searchArticles,
    updateArticleWebsiteSettings,
} from "../../../Components/Article/ArticleServices";

import { Article } from "../../../Components/Article/Interfaces";
import ArticleImagesManager, { ArticleImages } from "../../../Components/Article/ArticleImagesManager";

/** Long enough for a real product description (the column is TEXT). */
const DESCRIPTION_MAX = 5000;

const WebsiteArticlesManager = () => {
    const [websiteArticles, setWebsiteArticles] = useState<Article[]>([]);
    const [searchText, setSearchText] = useState("");
    const [searchResults, setSearchResults] = useState<Article[]>([]);
    const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
    const [settingsModal, setSettingsModal] = useState(false);
    const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchLoading, setSearchLoading] = useState(false);
    // New title waiting for the "website only / permanently" answer
    const [pendingTitle, setPendingTitle] = useState<{ title: string; settings: any } | null>(null);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalCount, setTotalCount] = useState(0);

    const searchContainerRef = useRef<HTMLDivElement>(null);
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const API_BASE = process.env.REACT_APP_API_BASE;
    const IMAGE_BASE = API_BASE ? API_BASE.replace('/api', '') : 'http://localhost:5000';

    const getImageUrl = (path: string | null | undefined) => {
        if (!path) return "";
        if (path.startsWith('http')) return path;
        return `${IMAGE_BASE}/${path.replace(/\\/g, "/")}`;
    };

    // Fetch articles already on website with pagination
    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const response = await searchArticles({
                onWebsite: true,
                page: currentPage,
                limit: pageSize,
                sortBy: "article.updated_at",
                sortOrder: "DESC"
            });

            const formattedArticles = response.articles.map((a: any) => ({
                ...a,
                type: a.type?.toLowerCase() === "consigné" ? "Consigné" : "Non Consigné",
                createdAt: a.createdAt || new Date().toISOString(),
                taux_fodec: Boolean(a.taux_fodec),
                tva: a.tva ? a.tva.toString() : "0",
                pua_ht: Number(a.pua_ht) || 0,
                puv_ht: Number(a.puv_ht) || 0,
                on_website: Boolean(a.on_website),
                is_offre: Boolean(a.is_offre),
                is_top_seller: Boolean(a.is_top_seller),
                is_new_arrival: Boolean(a.is_new_arrival),
                website_images: a.website_images || [],
                website_description: a.website_description || ""
            }));

            setWebsiteArticles(formattedArticles);
            setTotalCount(response.total);
            setLoading(false);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Échec du chargement des données");
            setLoading(false);
        }
    }, [currentPage, pageSize]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Search functionality with debouncing and server-side fetch
    const handleSearch = useCallback((text: string) => {
        setSearchText(text);
        
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        if (text.length >= 3) {
            setSearchLoading(true);
            searchTimeoutRef.current = setTimeout(async () => {
                try {
                    const response = await searchArticles({
                        query: text,
                        onWebsite: false, // Only search for articles NOT on website
                        limit: 10
                    });
                    setSearchResults(response.articles);
                    setSearchDropdownOpen(true);
                } catch (err) {
                    console.error("Search error:", err);
                } finally {
                    setSearchLoading(false);
                }
            }, 500);
        } else {
            setSearchResults([]);
            setSearchDropdownOpen(false);
            setSearchLoading(false);
        }
    }, []);
    
    // Add article to website - FIXED to refetch data after successful add
    const handleAddToWebsite = useCallback(async (articleToAdd: Article, event?: React.MouseEvent) => {
        if (event) {
            event.stopPropagation(); // Prevent click from bubbling up
        }
        
        try {
            setSearchDropdownOpen(false); // Close dropdown immediately
            setSearchText(""); // Clear search
            
            // Update article to be on website (an existing description is kept)
            await updateArticleWebsiteSettings(articleToAdd.id, {
                on_website: true,
                is_offre: false,
                is_top_seller: false,
                is_new_arrival: false,
            });
    
            // Refetch data to get fresh state from server
            await fetchData();
            
            toast.success(`Article "${articleToAdd.designation}" ajouté au site web`);
        } catch (err) {
            toast.error("Échec de l'ajout au site web");
            await fetchData();
            setSearchDropdownOpen(true); // Reopen dropdown on error
            setSearchText(articleToAdd.designation); // Restore search text
        }
    }, [fetchData]);

  
    // Remove article from website
    const handleRemoveFromWebsite = useCallback(async (articleId: number) => {
        try {
            await updateArticleWebsiteSettings(articleId, {
                on_website: false,
                is_offre: false,
                is_top_seller: false,
                is_new_arrival: false
            });

            await fetchData();
            toast.success("Article retiré du site web");
        } catch (err) {
            toast.error("Échec du retrait du site web");
        }
    }, [fetchData]);



    // Images are saved by ArticleImagesManager itself; keep the table in step.
    const handleImagesChange = useCallback((articleId: number, images: ArticleImages) => {
        setWebsiteArticles(prev => prev.map(a =>
            a.id === articleId ? { ...a, image: images.image || "", website_images: images.website_images } : a
        ));
    }, []);

useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
            setSearchDropdownOpen(false);
        }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
}, []);

// Also update the handleOpenSettings to ensure fresh data
const handleOpenSettings = useCallback((article: Article) => {
    setSelectedArticle(article);
    setSettingsModal(true);
}, []);

    const saveSettings = async (articleId: number, settings: any) => {
        try {
            // Images are already saved by the images manager.
            await updateArticleWebsiteSettings(articleId, settings);
            await fetchData();

            setPendingTitle(null);
            setSettingsModal(false);
            toast.success("Paramètres mis à jour avec succès");
        } catch (err) {
            toast.error("Échec de la mise à jour des paramètres");
        }
    };

    // Form validation
const validation = useFormik({
    enableReinitialize: true,
    initialValues: {
        title: selectedArticle?.website_designation || selectedArticle?.designation || "",
        is_offre: selectedArticle?.is_offre || false,
        is_top_seller: selectedArticle?.is_top_seller || false,
        is_new_arrival: selectedArticle?.is_new_arrival || false,
        website_description: selectedArticle?.website_description || ""
    },
    validationSchema: Yup.object({
        title: Yup.string().trim().required("La désignation est requise").max(255, "255 caractères maximum"),
        website_description: Yup.string().max(DESCRIPTION_MAX, `La description ne doit pas dépasser ${DESCRIPTION_MAX} caractères`)
    }),
    onSubmit: async (values) => {
        if (!selectedArticle) return;

        const { title, ...settings } = values;
        const newTitle = title.trim();
        const shownTitle = selectedArticle.website_designation || selectedArticle.designation;

        if (newTitle === (shownTitle || "").trim()) {
            await saveSettings(selectedArticle.id, settings);
        } else if (newTitle === (selectedArticle.designation || "").trim()) {
            // Back to the article's own name: just drop the website title
            await saveSettings(selectedArticle.id, { ...settings, website_designation: "" });
        } else {
            setPendingTitle({ title: newTitle, settings });
        }
    }
});

    const closeSettings = () => {
        setSettingsModal(false);
        validation.resetForm(); // forget unsaved edits
    };

    // Columns for website articles table
    const columns = useMemo(
        () => [
            {
                header: "Image",
                accessorKey: "image",
                enableColumnFilter: false,
                cell: (cell: any) => {
                    const article = cell.row.original;
                    const mainImage = article.image;
                    const hasAdditionalImages = article.website_images && article.website_images.length > 0;
                    const totalImages = (mainImage ? 1 : 0) + (article.website_images?.length || 0);

                    return (
                        <div className="d-flex align-items-center">
                            {mainImage ? (
                                <img 
                                    src={getImageUrl(mainImage)}
                                    alt={article.nom}
                                    className="rounded"
                                    style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                                />
                            ) : hasAdditionalImages ? (
                                <img 
                                    src={getImageUrl(article.website_images[0])}
                                    alt={article.nom}
                                    className="rounded"
                                    style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                                />
                            ) : (
                                <div 
                                    className="rounded bg-light d-flex align-items-center justify-content-center"
                                    style={{ width: '50px', height: '50px' }}
                                >
                                    <i className="ri-image-line text-muted"></i>
                                </div>
                            )}
                            {totalImages > 1 && (
                                <Badge color="info" className="ms-1">
                                    +{totalImages - 1}
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                header: "Référence",
                accessorKey: "reference",
                enableColumnFilter: false,
            },
            
            {
                header: "Désignation",
                accessorKey: "designation",
                enableColumnFilter: false,
                cell: (cell: any) => {
                    const article = cell.row.original;
                    return (
                        <>
                            {article.designation}
                            {article.website_designation && (
                                <small className="d-block text-primary">
                                    <i className="ri-global-line me-1"></i>
                                    Sur le site : {article.website_designation}
                                </small>
                            )}
                        </>
                    );
                },
            },
            {
                header: "Prix de vente (TTC)",
                accessorKey: "puv_ttc",
                enableColumnFilter: false,
                cell: (cell: any) => {
                    const value = cell.getValue();
                    return <>{value != null ? Number(value).toFixed(2) : '0.00'} TND</>;
                },
            },
            {
                header: "Offre",
                accessorKey: "is_offre",
                enableColumnFilter: false,
                cell: (cell: any) => (
                    <Badge color={cell.getValue() ? "success" : "secondary"}>
                        {cell.getValue() ? "✔" : "✘"}
                    </Badge>
                ),
            },
            {
                header: "Top Vente",
                accessorKey: "is_top_seller",
                enableColumnFilter: false,
                cell: (cell: any) => (
                    <Badge color={cell.getValue() ? "warning" : "secondary"}>
                        {cell.getValue() ? "✔" : "✘"}
                    </Badge>
                ),
            },
            {
                header: "Nouveauté",
                accessorKey: "is_new_arrival",
                enableColumnFilter: false,
                cell: (cell: any) => (
                    <Badge color={cell.getValue() ? "info" : "secondary"}>
                        {cell.getValue() ? "✔" : "✘"}
                    </Badge>
                ),
            },
            {
                header: "Action",
                cell: (cellProps: any) => {
                    const article = cellProps.row.original;
                    return (
                        <div className="hstack gap-2">
                            <Button
                                color="primary"
                                size="sm"
                                onClick={() => handleOpenSettings(article)}
                            >
                                <i className="ri-settings-line me-1"></i> Paramètres
                            </Button>
                            <Button
                            color="danger"
                            size="sm"
                            onClick={() => handleRemoveFromWebsite(article.id)}
                        >
                            <i className="ri-delete-bin-line me-1"></i> Retirer
                        </Button>
                        </div>
                    );
                },
            },
        ],
        [handleOpenSettings, handleRemoveFromWebsite]
    );

    return (
        <div className="page-content">
            <Container fluid>
                <BreadCrumb title="Gestion du Site Web" pageTitle="Site Web" />

                <Row>
                    <Col lg={12}>
                        <Card>
                            <CardHeader className="card-header border-0">
                                <Row className="align-items-center gy-3">
                                    <div className="col-sm">
                                        <h5 className="card-title mb-0">Articles sur le Site Web</h5>
                                    </div>
                                    <div className="col-sm-auto">
                                        <div className="d-flex gap-1 flex-wrap">
                                            <span className="badge bg-success">
                                                {websiteArticles.length} article(s) sur le site
                                            </span>
                                        </div>
                                    </div>
                                </Row>
                            </CardHeader>

                            <CardBody className="pt-0">
                                {/* Search Section */}
                                <Row className="mb-4">
    <Col md={8}>
        <div className="position-relative" ref={searchContainerRef}>
            <Input
                type="text"
                className="form-control search-input"
                placeholder="Rechercher des articles à ajouter au site web (3 caractères minimum)..."
                value={searchText}
                onChange={(e) => handleSearch(e.target.value)}
                autoComplete="off"
                onFocus={() => {
                    if (searchText.length >= 3) {
                        setSearchDropdownOpen(true);
                    }
                }}
            />
            {searchLoading ? (
                <div 
                    className="position-absolute"
                    style={{ 
                        right: '15px', 
                        top: '50%', 
                        transform: 'translateY(-50%)',
                        zIndex: 4 
                    }}
                >
                    <Spinner size="sm" color="primary" />
                </div>
            ) : (
                <i 
                    className={`ri-search-line search-icon position-absolute pointer-events-none ${
                        searchText.length >= 3 ? 'text-primary' : 'text-muted'
                    }`}
                    style={{ 
                        right: '15px', 
                        top: '50%', 
                        transform: 'translateY(-50%)',
                        pointerEvents: 'none',
                        zIndex: 4 
                    }}
                ></i>
            )}
            
            {/* Dropdown for search results */}
            {searchDropdownOpen && searchResults.length > 0 && (
                <div 
                    className="position-absolute w-100 shadow-lg border rounded bg-white z-3 dropdown-search-results"
                    style={{ 
                        top: 'calc(100% + 5px)', 
                        maxHeight: '300px', 
                        overflowY: 'auto',
                        background: 'white'
                    }}
                >
                    {searchResults.map(article => (
                        <div 
                            key={article.id}
                            className="p-3 border-bottom d-flex justify-content-between align-items-center search-result-item"
                            onClick={(e) => handleAddToWebsite(article, e)}
                            style={{ 
                                cursor: 'pointer',
                                transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#f8f9fa';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = 'white';
                            }}
                        >
                            <div className="flex-grow-1 pe-3">
                                <div className="fw-semibold text-truncate" style={{ maxWidth: '200px' }}>
                                    {article.reference} - {article.designation}
                                </div>
                                <small className="text-muted d-block">{article.designation}</small>
                                {article.categorie?.nom && (
                                    <small className="text-muted">
                                        {article.categorie.nom}
                                    </small>
                                )}
                            </div>
                            <Badge color="success">
                                <i className="ri-add-line me-1"></i> Ajouter
                            </Badge>
                        </div>
                    ))}
                </div>
            )}
            
            {/* No results message */}
            {searchDropdownOpen && searchText.length >= 3 && searchResults.length === 0 && (
                <div 
                    className="position-absolute w-100 shadow-lg border rounded bg-white z-3 p-3 text-center no-results-dropdown"
                    style={{ top: 'calc(100% + 5px)' }}
                >
                    <i className="ri-search-eye-line fs-4 text-muted mb-2 d-block"></i>
                    <div className="text-muted">Aucun article trouvé</div>
                </div>
            )}
        </div>
    </Col>
    <Col md={4}>
        <div className="text-end">
            <Button color="primary" onClick={() => fetchData()}>
                <i className="ri-refresh-line me-1"></i> Actualiser
            </Button>
        </div>
    </Col>
</Row>

                                {/* Website Articles Table */}
                                {loading ? (
                                    <Loader />
                                ) : websiteArticles.length > 0 ? (
                                    <TableContainer
                                        columns={columns}
                                        data={websiteArticles}
                                        isGlobalFilter={false}
                                        isPagination={true}
                                        totalDataCount={totalCount}
                                        currentPage={currentPage - 1}
                                        onPageChange={(page: number) => setCurrentPage(page + 1)}
                                        onPageSizeChange={(size: number) => setPageSize(size)}
                                        customPageSize={pageSize}
                                        divClass="table-responsive table-card mb-1"
                                        tableClass="align-middle table-nowrap"
                                        theadClass="table-light text-muted text-uppercase"
                                    />
                                ) : (
                                    <div className="text-center py-5">
                                        <i className="ri-store-2-line display-4 text-muted"></i>
                                        <h5 className="mt-3">Aucun article sur le site web</h5>
                                        <p className="text-muted">
                                            Utilisez la barre de recherche ci-dessus pour ajouter des articles à votre site web.
                                        </p>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Settings Modal */}
                <Modal isOpen={settingsModal} toggle={closeSettings} centered size="lg">
                    <ModalHeader toggle={closeSettings}>
                        Paramètres Site Web - {selectedArticle?.designation}
                    </ModalHeader>
                    <Form onSubmit={validation.handleSubmit}>
                        <ModalBody>
                            {selectedArticle && (
                                <>
                                    {/* Article Info */}
                                    <Row className="mb-3">
                                        <Col md={6}>
                                            <Label className="form-label fw-semibold">Référence</Label>
                                            <p>{selectedArticle.reference}</p>
                                        </Col>
                                        <Col md={6}>
                                            <Label className="form-label fw-semibold">Prix de vente TTC</Label>
                                            <p>{selectedArticle.puv_ttc ? Number(selectedArticle.puv_ttc).toFixed(2) : '0.00'} TND</p>
                                        </Col>
                                    </Row>

                                    {/* Title */}
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Label for="title" className="form-label fw-semibold">Désignation (titre sur le site web)</Label>
                                            <Input
                                                type="text"
                                                name="title"
                                                id="title"
                                                value={validation.values.title}
                                                onChange={validation.handleChange}
                                                onBlur={validation.handleBlur}
                                                invalid={!!(validation.touched.title && validation.errors.title)}
                                            />
                                            {validation.touched.title && validation.errors.title ? (
                                                <FormFeedback type="invalid">{validation.errors.title}</FormFeedback>
                                            ) : null}
                                            {selectedArticle.website_designation && (
                                                <small className="d-block text-muted mt-1">
                                                    Nom de l'article dans l'ERP : <strong>{selectedArticle.designation}</strong>{" "}
                                                    <Button
                                                        type="button"
                                                        color="link"
                                                        size="sm"
                                                        className="p-0 align-baseline"
                                                        onClick={() => validation.setFieldValue("title", selectedArticle.designation)}
                                                    >
                                                        Reprendre ce nom
                                                    </Button>
                                                </small>
                                            )}
                                        </Col>
                                    </Row>

                                    {/* Status Settings */}
                                    <Row className="mb-3">
                                        <Col md={4}>
                                            <div className="form-check form-switch">
                                                <Input
                                                    name="is_offre"
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    onChange={validation.handleChange}
                                                    checked={validation.values.is_offre}
                                                    id="offreSwitch"
                                                />
                                                <Label className="form-check-label fw-semibold" for="offreSwitch">
                                                    En Offre
                                                </Label>
                                            </div>
                                        </Col>
                                        <Col md={4}>
                                            <div className="form-check form-switch">
                                                <Input
                                                    name="is_top_seller"
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    onChange={validation.handleChange}
                                                    checked={validation.values.is_top_seller}
                                                    id="topSellerSwitch"
                                                />
                                                <Label className="form-check-label fw-semibold" for="topSellerSwitch">
                                                    Top Vente
                                                </Label>
                                            </div>
                                        </Col>
                                        <Col md={4}>
                                            <div className="form-check form-switch">
                                                <Input
                                                    name="is_new_arrival"
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    onChange={validation.handleChange}
                                                    checked={validation.values.is_new_arrival}
                                                    id="newArrivalSwitch"
                                                />
                                                <Label className="form-check-label fw-semibold" for="newArrivalSwitch">
                                                    Nouveauté
                                                </Label>
                                            </div>
                                        </Col>
                                    </Row>

                                    {/* Description */}
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Label for="website_description" className="form-label fw-semibold">Description pour le site web</Label>
                                            <Input
                                                type="textarea"
                                                name="website_description"
                                                id="website_description"
                                                rows={8}
                                                placeholder="Caractéristiques, dimensions, matière, puissance, conseils d'utilisation..."
                                                value={validation.values.website_description}
                                                onChange={validation.handleChange}
                                                onBlur={validation.handleBlur}
                                                invalid={!!(validation.touched.website_description && validation.errors.website_description)}
                                            />
                                            {validation.touched.website_description && validation.errors.website_description ? (
                                                <FormFeedback type="invalid">{validation.errors.website_description}</FormFeedback>
                                            ) : null}
                                            <small className={`d-block text-end ${validation.values.website_description.length > DESCRIPTION_MAX ? "text-danger" : "text-muted"}`}>
                                                {validation.values.website_description.length} / {DESCRIPTION_MAX} caractères · les retours à la ligne sont gardés sur le site
                                            </small>
                                        </Col>
                                    </Row>

                                    {/* Images Management */}
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Label className="form-label fw-semibold">Images (principale + autres)</Label>
                                            <ArticleImagesManager
                                                articleId={selectedArticle.id}
                                                image={selectedArticle.image}
                                                websiteImages={selectedArticle.website_images}
                                                onChange={(images) => handleImagesChange(selectedArticle.id, images)}
                                            />
                                        </Col>
                                    </Row>
                                </>
                            )}
                        </ModalBody>
                        <div className="modal-footer">
                            <Button
                                type="button"
                                color="light"
                                onClick={closeSettings}
                            >
                                Annuler
                            </Button>
                            <Button type="submit" color="success">
                                <i className="ri-save-line me-1"></i> Enregistrer
                            </Button>
                        </div>
                    </Form>
                </Modal>

                {/* Website only, or rename the article? */}
                <Modal isOpen={!!pendingTitle} toggle={() => setPendingTitle(null)} centered>
                    <ModalHeader toggle={() => setPendingTitle(null)}>
                        Où appliquer la nouvelle désignation ?
                    </ModalHeader>
                    <ModalBody>
                        <p className="mb-3 fw-semibold">« {pendingTitle?.title} »</p>
                        <div className="d-grid gap-2">
                            <Button
                                color="primary"
                                onClick={() =>
                                    selectedArticle && pendingTitle &&
                                    saveSettings(selectedArticle.id, {
                                        ...pendingTitle.settings,
                                        website_designation: pendingTitle.title,
                                    })
                                }
                            >
                                <i className="ri-global-line me-1"></i> Sur le site web uniquement
                            </Button>
                            <small className="text-muted mb-2">
                                L'article garde le nom « {selectedArticle?.designation} » dans l'ERP et sur les documents.
                            </small>
                            <Button
                                color="warning"
                                onClick={() =>
                                    selectedArticle && pendingTitle &&
                                    saveSettings(selectedArticle.id, {
                                        ...pendingTitle.settings,
                                        designation: pendingTitle.title,
                                    })
                                }
                            >
                                <i className="ri-edit-2-line me-1"></i> Modifier l'article définitivement
                            </Button>
                            <small className="text-muted mb-2">
                                Le nom change aussi dans l'ERP (liste des articles, nouveaux documents).
                            </small>
                            <Button color="light" onClick={() => setPendingTitle(null)}>
                                Annuler
                            </Button>
                        </div>
                    </ModalBody>
                </Modal>
                <ToastContainer closeButton={false} limit={1} />
            </Container>
        </div>
    );
};

export default WebsiteArticlesManager;