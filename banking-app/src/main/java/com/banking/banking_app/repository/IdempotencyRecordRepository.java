package com.banking.banking_app.repository;

import com.banking.banking_app.entity.IdempotencyRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdempotencyRecordRepository
        extends JpaRepository<IdempotencyRecord, Long> {

    boolean existsByIdempotencyKey(String idempotencyKey);
}