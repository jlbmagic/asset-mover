export const assetMoverFieldMap = {
  source: {
    id: "fieldData.__kp_TitleID",
    titleId: "fieldData.__kp_TitleID",
    recordId: "recordId",
    modId: "modId",
    name: "fieldData.Title",
    titleNumber: "fieldData.TitleNumber",
    date: "fieldData.Date",
    companyId: "fieldData._kf_CompanyID",
    assets: "portalData.Assets",
  },
  records: {
    id: "ttl_ASSET__active::__kp_Asset_ID",
    recordId: "recordId",
    modId: "modId",
    name: "ttl_ASSET__active::PTABarcode",
    barcode: "ttl_ASSET__active::AssetBarcode",
    creationDate: "ttl_ASSET__active::CreationDate",
    currentLocation: "ttl_ASSET__active::CurrentLocation",
    destinationId: "ttl_ASSET__active::_kf_CompanyID",
    titleId: "ttl_ASSET__active::_kf_TitleID",
  },
  destination: {
    id: "fieldData.__kp_CompanyID",
    recordId: "recordId",
    modId: "modId",
    name: "fieldData.CompanyName",
    accountNumber: "fieldData.AccountNumber",
    storageAcctName: "fieldData.StorageAcctName",
  },
  transfer: {
    sourceLayout: "api_titles_assets",
    createSourceFields: {
      name: "Title",
      companyId: "_kf_CompanyID",
    },
  },
};