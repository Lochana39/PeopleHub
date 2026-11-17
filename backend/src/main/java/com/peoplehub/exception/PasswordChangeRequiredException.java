package com.peoplehub.exception;

import org.springframework.security.access.AccessDeniedException;

public class PasswordChangeRequiredException extends AccessDeniedException {

    public PasswordChangeRequiredException() {
        super("You must change your temporary password before continuing");
    }
}