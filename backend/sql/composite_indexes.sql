SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';

CREATE INDEX idx_city_price   ON rets_property (L_City, L_SystemPrice);
CREATE INDEX idx_zip_price    ON rets_property (L_Zip, L_SystemPrice);
CREATE INDEX idx_listing_date ON rets_property (ListingContractDate);
